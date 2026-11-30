# モジュールリファレンス

## 1. この文書の目的

この文書は、img2のソースコードに存在するディレクトリ、ファイル、主要関数、クラス、モジュール間の依存関係を索引としてまとめる。

主な読者は、プロジェクトを個人で開発する本人である。

- プロダクト方針: [`01_product-overview.md`](./01_product-overview.md)
- システム構成: [`02_system-architecture.md`](./02_system-architecture.md)
- 処理フロー: [`03_application-flow.md`](./03_application-flow.md)
- データモデル: [`04_data-model.md`](./04_data-model.md)
- 開発手順: [`06_development-guide.md`](./06_development-guide.md)
- 開発計画: [`07_roadmap.md`](./07_roadmap.md)

この文書は、実在するファイルと関数を現行リファレンスとして扱う。将来のProduct・Part・Resource表示で追加が必要になる可能性があるモジュールは、別節で「変更候補」「未実装」として示す。存在しないファイル名を、現行実装として記述しない。

## 2. リポジトリ構成

```text
img2obj/
  index.html
  package.json
  vite.config.js
  README.md
  src/
    main.js
    styles/
      main.css
    app/
    ui/
    core/
      config/
      detectors/
      labels/
      resources/
      pipeline/
    lib/
      upload/
      image/
      detection/
  docs/
```

ドキュメントの分類とソースの分類は別である。`docs/`に現行機能を実装するコードはなく、ソースの責務を説明する文書である。

## 3. ルートファイル

### 3.1 `index.html`

ブラウザに最初に表示されるHTMLである。

- アプリケーション用ルート要素`<div id="app">`を定義する。
- [`main.js`](../src/main.js)をES Moduleとして読み込む。
- 画面の主要DOMはこのファイルから直接は作らず、JavaScriptで生成する。

根拠: [`index.html`](../index.html)

### 3.2 `src/main.js`

アプリケーションのブラウザ側エントリーポイントである。

担当処理は次の通りである。

- [`main.css`](../src/styles/main.css)を読み込む。
- [`mountApp()`](../src/app/index.js)を呼び出す。
- `index.html`の`#app`をルート要素として渡す。

根拠: [`main.js`](../src/main.js)

### 3.3 `package.json`

プロジェクト名、npmスクリプト、開発依存関係を定義する。

| 項目 | 値 |
|---|---|
| パッケージ名 | `img2obj` |
| Viteバージョン | `^6.3.5` |
| 開発サーバー | `npm run dev` |
| ビルド | `npm run build` |
| プレビュー | `npm run preview` |

ES Modulesを使用するため、`type`は`module`である。

現在確認できるテストスクリプトはない。

根拠: [`package.json`](../package.json)

### 3.4 `vite.config.js`

Viteのサーバー設定、ビルドプレビュー設定、Cloud Vision APIプロキシを定義する。

主要設定は次の通りである。

- 開発サーバーのホストを公開し、ポート5173を使用する。
- プレビューサーバーにも同じプロキシ設定を適用する。
- `/api/vision`へのリクエストを`https://vision.googleapis.com`へ転送する。
- 環境変数`GOOGLE_CLOUD_VISION_API_KEY`があれば、Vision APIのクエリにAPIキーを付与する。

根拠: [`vite.config.js`](../vite.config.js)

### 3.5 `README.md`

プロジェクトの目的、セットアップ、既存の設計方針、ロードマップを記載する入口文書である。

新しいデータ方針と旧方針が混在する箇所があるため、詳細文書を正とし、READMEは全体への入口として整理する想定である。

## 4. `src/app/`

`app/`は、画面操作をアプリケーション状態へ変換する制御層である。

### 4.1 `app/index.js`

[`mountApp()`](../src/app/index.js)はアプリケーションの起動処理を担当する。

入力はルートHTML要素である。

処理:

1. `createAppLayout(rootEl)`でUI要素を生成する。
2. `createAppController(refs)`で操作ロジックを生成する。
3. `bindLayoutEvents(refs, handlers)`でファイル選択・分析・画像変更・リセットを接続する。
4. Controllerへ`AppState.IDLE`を設定する。

依存先は`controller.js`、`constants.js`、`ui/layout.js`である。

### 4.2 `app/controller.js`

[`createAppController()`](../src/app/controller.js)は、画像選択から分析、選択、リセットまでの操作ロジックを管理する。

主な内部状態:

- `objectUrl`: プレビュー画像のブラウザ内Object URL
- `lastDetections`: 最新の検出結果配列
- `selectedSelectionId`: 現在選択中の検出枠
- `resizeListener`: ウィンドウリサイズ時の再描画ハンドラー

主要な内部関数:

| 関数 | 責務 |
|---|---|
| `cleanupObjectUrl()` | プレビュー画像のObject URLを解放 |
| `clearOverlay()` | バウンディングボックスCanvasをクリア |
| `redrawResults()` | 検出結果と選択状態を再描画 |
| `handleObjectSelect(selectionId)` | `selectionId`で物体選択状態を更新 |
| `attachResizeRedraw()` | リサイズ時再描画を登録 |
| `detachResizeRedraw()` | リサイズ時再描画を解除 |
| `handleSelectedFile(file)` | ファイル検証、プレビュー生成、画像ロード |
| `analyzeImage()` | 画像分析、検出、結果描画 |
| `resetAll()` | 検出状態・UI・Object URLを初期化 |
| `triggerFilePick()` | ファイル選択ダイアログを開く |

戻り値は次の操作関数を含む公開オブジェクトである。

- `handleSelectedFile`
- `analyzeImage`
- `resetAll`
- `triggerFilePick`
- `setState`

依存先はDetector Provider、画像ユーティリティ、ファイル検証、結果描画、状態管理である。

### 4.3 `app/state.js`

[`applyAppState()`](../src/app/state.js)は、アプリ状態に応じてアップロード領域、プレビュー、結果、エラー、ステータス、ボタンを更新する。

状態ごとに表示する要素、ボタンの有効・無効、エラー文言を切り替える。

このファイルは辞書や検出エンジンを直接扱わない。

### 4.4 `app/constants.js`

[`AppState`](../src/app/constants.js)は次の文字列定数を定義する。

- `idle`
- `imageSelected`
- `modelLoading`
- `analyzing`
- `done`
- `error`

画面状態を文字列リテラルではなく定数経由で参照する。

## 5. `src/ui/`

`ui/`はDOM生成、イベント登録、Canvas描画、HTML要素描画を担当する。

### 5.1 `ui/layout.js`

[`createAppLayout()`](../src/ui/layout.js)はアプリ全体のDOMを生成し、主要な要素参照を返す。

主な参照:

- `fileInput`
- `dropArea`
- `statusMessage`
- `errorAlert`
- `uploadCard`
- `previewCard`
- `previewInner`
- `previewImg`
- `bboxCanvas`
- `resultsSection`
- `resultsList`
- `resourcePanel`
- `analyzeBtn`
- `changeBtn`
- `resetBtn`

[`bindLayoutEvents()`](../src/ui/layout.js)は、ファイル選択、ドラッグ&ドロップ、キーボード、分析、画像変更、リセットのイベントを登録する。

### 5.2 `ui/dom.js`

DOM操作の補助関数を提供する。

| 関数 | 責務 |
|---|---|
| `showEl(el, show)` | `display`の表示・非表示 |
| `setButtonDisabled(buttons, disabled)` | 複数ボタンの有効・無効 |
| `showLoading(container, text)` | スピナーと読み込み文言を表示 |

ドメインデータや認識処理を直接扱わない。

### 5.3 `ui/renderResults.js`

[`renderResults()`](../src/ui/renderResults.js)は、検出枠、物体一覧、資源パネルの描画を統合する。

主な処理:

- `renderBoundingBoxes()`でCanvas枠を描画する。
- 検出結果をスコア降順で一覧ボタンへ変換する。
- `resolveDisplayLabel()`で正規表示名を解決する。
- `selectionId`と一致するボタンを選択状態へする。
- 選択中の検出オブジェクトを特定し、資源パネルへ渡す。

物体選択時は、`selectionId`をControllerへ返す。

### 5.4 `ui/renderBoundingBoxes.js`

[`renderBoundingBoxes()`](../src/ui/renderBoundingBoxes.js)はCanvasへバウンディングボックスとラベルを描画する。

主な補助関数:

| 関数 | 責務 |
|---|---|
| `getColorForIndex(i)` | 枠と一覧で共通の色を返す |
| `hexToRgb(hex)` | 色をRGBへ変換 |
| `formatScore(score)` | スコアをパーセント文字へ変換 |

画像の`object-fit: contain`領域を[`getContainedImageMetrics()`](../src/lib/image/imageUtils.js)で計算し、座標・余白・DPRを考慮して描画する。

選択中の枠は太線で描画し、他の枠を薄くする。

### 5.5 `ui/renderResourcePanel.js`

[`renderResourcePanel()`](../src/ui/renderResourcePanel.js)は、選択中の物体に対する資源パネルを描画する。

現行処理では、[`resolveResourceView()`](../src/core/resources/resourceResolver.js)へ`objectId`を渡し、次の状態ごとに表示を切り替える。

- `mapped`: 資源一覧
- `pending`: 準備中
- `out_of_scope`: 対象外
- `unknown`: 種類未登録

辞書は直接importせず、リゾルバの結果だけを利用する。

将来の製品→部品→資源表示でも、このコンポーネントを拡張または分割する候補がある。

## 6. `src/core/`

`core/`はドメイン固有の処理、画像認識、ラベル、資源データを担当する。

### 6.1 `core/config/api.js`

[`VISION_API_ENDPOINT`](../src/core/config/api.js)は、ブラウザが呼び出すCloud Vision APIの相対パスを定義する。

現行値は`/api/vision/v1/images:annotate`である。

実際の外部ホストへはViteプロキシが転送する。

### 6.2 `core/detectors/detectorProvider.js`

[`getDetector()`](../src/core/detectors/detectorProvider.js)はDetectorインスタンスをキャッシュする差し替えポイントである。

現行では、モジュールロード時に`CloudVisionDetector`を生成し、`load()`を完了してから返す。

別の画像認識エンジンへ変更する場合は、Providerから返す実装を差し替える設計である。

### 6.3 `core/detectors/cloudVisionDetector.js`

[`CloudVisionDetector`](../src/core/detectors/cloudVisionDetector.js)はGoogle Cloud Vision APIの検出処理を担当する。

主要処理:

- `load()`: Detectorの準備状態を設定する。
- `detect(imageElement)`: 画像をBase64へ変換し、APIへリクエストする。
- 英語ラベルから`objectId`へ変換する。
- 正規化頂点から`bbox`へ変換する。
- 信頼度・除外ラベルフィルターを適用する。
- 重複枠を除去する。

内部補助関数:

| 関数 | 責務 |
|---|---|
| `createSelectionId()` | 分析ごとの選択用一時ID生成 |
| `normalizedVerticesToBbox()` | 正規化座標からピクセル座標へ変換 |
| `parseVisionError()` | APIエラーの種類を利用者向け文言へ変換 |

### 6.4 `core/labels/objectTypes.js`

[`objectTypes`](../src/core/labels/objectTypes.js)は物体の安定な`objectId`、日本語名、英語名、カテゴリを定義する。

スマートフォンは次のエントリを持つ。

```js
smartphone: {
  labelJa: "スマートフォン",
  labelEn: "Smartphone",
  category: "electronics"
}
```

`OBJECT_IDS`は登録済み`objectId`の配列である。

### 6.5 `core/labels/objectCategories.js`

[`objectCategories`](../src/core/labels/objectCategories.js)は物体カテゴリと、資源対応表を作る対象かを定義する。

例として、電子機器は`resourceMappable: true`、人・動物と植物は`false`である。

カテゴリは資源を継承するために使わず、対象外判定やメタ情報として使う。

### 6.6 `core/labels/labelEnToObjectId.js`

[`labelEnToObjectId`](../src/core/labels/labelEnToObjectId.js)は、正規化した英語ラベルを既存の`objectId`へ対応付ける辞書である。

完全一致を基本とし、曖昧マッチは行わない。

例:

- `mobile phone` → `smartphone`
- `phone` → `smartphone`
- `cell phone` → `smartphone`
- `mug` → `cup`

### 6.7 `core/labels/objectIdResolver.js`

主要なラベル解決関数を提供する。

| 関数 | 責務 |
|---|---|
| `resolveObjectId(labelEn)` | 英語ラベルから`objectId`へ変換 |
| `resolveObjectLabelJa(objectId)` | `objectId`から日本語表示名へ変換 |
| `resolveObjectCategory(objectId)` | カテゴリ情報を解決 |
| `resolveDisplayLabel(obj)` | 検出オブジェクトの表示名を解決 |

UIや資源リゾルバは、辞書を直接参照せずこのモジュールを窓口として利用できる。

### 6.8 `core/labels/labelResolver.js`

[`resolveLabelJa()`](../src/core/labels/labelResolver.js)は英語ラベルを従来の日本語辞書へ変換するフォールバックである。

対象は[`visionLabelsJa.js`](../src/core/labels/visionLabelsJa.js)と[`objectLabelsJa.js`](../src/core/labels/objectLabelsJa.js)である。

正規`objectId`の表示名が解決できる場合は、こちらより優先される。

### 6.9 `core/labels/excludedLabels.js`

検出から除外する英語ラベルを定義する。

現行では人を除外対象とする。

[`isExcludedLabel()`](../src/core/labels/excludedLabels.js)は完全一致または部分一致を確認する。

### 6.10 `core/labels/visionLabelsJa.js`

Google Cloud Visionの英語ラベルを日本語へ変換する辞書である。

ObjectTypeカタログの正規表示名が優先されるため、フォールバック辞書としての位置づけである。

### 6.11 `core/labels/objectLabelsJa.js`

COCO-SSD由来の英語ラベルを日本語へ変換する辞書である。

現在のDetectorはCloud Visionだが、過去のラベル体系やフォールバックを考慮して残されている。

### 6.12 `core/resources/resourceTypes.js`

[`resourceTypes`](../src/core/resources/resourceTypes.js)は資源マスタである。

各`resourceId`には次のデータ候補が定義される。

- 日本語表示名
- 英語表示名
- 資源カテゴリ
- リスト掲載有無
- リスク情報のリスト区分
- HS/LMEコード用フィールド

リスト区分と資源カテゴリは物体ごとに持たせず、資源マスタ側で管理する。

`RESOURCE_IDS`は登録済み資源IDの一覧である。

### 6.13 `core/resources/objectToResources.js`

[`objectToResources`](../src/core/resources/objectToResources.js)は、現行の物体カテゴリから資源へ直接対応付ける辞書である。

エントリは概念上次の形である。

```js
{
  resourceId: "aluminum",
  amount: "major"
}
```

`AMOUNT_LEVELS`は`major`、`minor`、`trace`である。`amount`は実測重量ではなく、重量の多寡を表す編集上の段階である。

調査時点で対応表は12件である。詳細件数や利用状況は[`04_data-model.md`](./04_data-model.md)を参照する。

### 6.14 `core/resources/resourceResolver.js`

資源辞書を参照する唯一の窓口として使われる。

主要関数:

| 関数 | 責務 |
|---|---|
| `resolveResources(objectId)` | 対応表と資源マスタを合成し、量順の資源配列を返す |
| `hasResourceMapping(objectId)` | 対応表の登録有無を返す |
| `resolveResourceView(objectId)` | 資源パネル用の4状態を返す |
| `resolveResourceLabelJa(resourceId)` | 資源IDから日本語表示名へ変換 |
| `validateResourceData()` | ID参照、分類、リスク情報を検証 |

[`resolveResourceView()`](../src/core/resources/resourceResolver.js)は次を返す。

- `mapped`
- `pending`
- `out_of_scope`
- `unknown`

`validateResourceData()`は起動時には実行せず、開発者が手動で呼び出す設計である。

### 6.15 `core/pipeline/createPipelineData.js`

[`createPipelineData()`](../src/core/pipeline/createPipelineData.js)は、将来のImage→Object→Source→News拡張を想定したデータ形式を返す。

現行では次の形である。

```js
{
  objects,
  sources: [],
  news: []
}
```

現在は`objects`以外が実装済み連携を意味しない。ソース側で戻り値も現時点の表示処理へ利用されていない。

## 7. `src/lib/`

`lib/`は再利用可能な補助処理を提供する。

### 7.1 `lib/upload/fileValidation.js`

[`validateImageFile()`](../src/lib/upload/fileValidation.js)はファイル形式とサイズを検証する。

- 最大サイズ: 10MB
- MIME: `image/jpeg`、`image/png`、`image/webp`
- 拡張子: `.jpg`、`.jpeg`、`.png`、`.webp`

検証失敗時は利用者向けエラー文字列と`ok: false`を返す。

### 7.2 `lib/image/imageToBase64.js`

[`imageElementToBase64()`](../src/lib/image/imageToBase64.js)は、HTMLImageElementをキャンバスへ描画し、JPEGのBase64文字列へ変換する。

画像サイズが取得できない場合やキャンバス処理に失敗した場合は例外を投げる。

### 7.3 `lib/image/imageUtils.js`

画像ロードと表示領域計算を担当する。

| 関数 | 責務 |
|---|---|
| `ensureImageLoaded(imgEl)` | load/errorを待ち、画像ロード完了を確認 |
| `getContainedImageMetrics()` | `object-fit: contain`領域の実表示サイズ・余白・倍率を計算 |
| `afterLayout(callback)` | requestAnimationFrameを2回待ってからコールバックを実行 |

リサイズ時の座標再計算や初回描画のレイアウト確定に使われる。

### 7.4 `lib/detection/detectionFilter.js`

[`filterDetections()`](../src/lib/detection/detectionFilter.js)は、検出配列から除外対象を削除する。

- 除外ラベルの判定
- 信頼度0.58未満の除外

閾値は`MIN_DETECTION_SCORE`として定義される。

### 7.5 `lib/detection/dedupeDetections.js`

重複検出枠を除去する。

主要定数:

- `DEDUPE_IOU_THRESHOLD = 0.8`
- `DEDUPE_IOU_LOG_THRESHOLD = 0.5`

主要関数:

| 関数 | 責務 |
|---|---|
| `calculateIoU(bboxA, bboxB)` | 二つのバウンディングボックスのIoUを計算 |
| `dedupeDetections(objects, options)` | 同じ`objectId`かつ閾値以上の重複を除去 |

重複除去は、信頼度の高い順に採用候補を選び、採用済み枠との重なりだけを比較する。

未知の`objectId = null`同士は、別物体の可能性があるため重複扱いにしない。

## 8. `src/styles/`

[`main.css`](../src/styles/main.css)は画面全体のスタイルを定義する。

主な領域:

- ヘッダー、ブランド、コンテナ
- アップロード領域
- プレビューとCanvas
- ステータス・エラー表示
- 認識結果一覧
- 資源パネル
- モバイル幅のレスポンシブ調整

CSSはデータ解決やアプリ状態遷移を直接管理しない。

## 9. 将来の代表製品・部品モデル導入候補

次のモジュールは、MVPで追加を検討する設計候補である。現時点ではソースに存在しない。

### 9.1 代表Product解決

追加候補の責務:

- `objectId`から代表製品へ解決する。
- 対象がスマートフォンである場合に、選定済みの1機種へ接続する。
- 画像が特定機種であることを意味しないよう、代表製品であることを情報へ持たせる。

既存の[`objectIdResolver.js`](../src/core/labels/objectIdResolver.js)へ追加するか、別モジュールへ分離するかは未決定である。

### 9.2 一般的なPart一覧

追加候補の責務:

- 代表製品の調査資料を基に一般的な部品一覧を保持する。
- 代表製品で確認できた部品、一般的な構成、代表製品で確認できない一般的な部品を区別する。
- 厳密な完全BOMとして扱わない。

概念上はProductを基準としてPart一覧を参照する。保存形式として、Productデータ内にネストするか別配列・別ファイルで管理するかは未決定である。

現時点では独立したモジュールやファイルは存在しない。

### 9.3 PartとResource・材料の対応

追加候補の責務:

- 各一般的なPartと対応するResourceや材料候補を保持する。
- 確認済み、推定、未確認の区別や出典を保持する。
- 現行の物体全体の`amount`区分と混同しない。

現行の[`objectToResources.js`](../src/core/resources/objectToResources.js)を、部品情報へ直接置き換えるのではなく、新データとの併存・段階移行を検討する。

### 9.4 製品・部品表示UI

変更候補:

- `renderResults.js`または別コンポーネントで、代表製品を表示する。
- 製品、部品、資源・材料へ段階的に探索できるパネルを追加する。
- 一般的な構成であること、推定・未確認であることを利用者へ明示する。

現在の[`renderResourcePanel.js`](../src/ui/renderResourcePanel.js)は現行の`objectId`から資源を直接表示する。将来の階層を組み込む際、既存を置換するか子コンポーネントへ分割するかは未決定である。

### 9.5 必須としない将来関係

以下はMVPの必須モジュールではない。

- `ProductPart`エンティティ
- `PartResource`として独立した汎用中間テーブル
- 共通Partマスタ
- 製品ごとの部品比較モジュール

複数製品対応や共通化の具体的な要件が生まれた場合のみ、構造を再検討する。

## 10. 現行モジュール依存の要約

主要な依存関係は次の通りである。

```mermaid
flowchart TD
    Main["main.js"]
    App["app/index.js"]
    Controller["app/controller.js"]
    Layout["ui/layout.js"]
    Results["ui/renderResults.js"]
    Panel["ui/renderResourcePanel.js"]
    Detector["core/detectors/detectorProvider.js"]
    Cloud["core/detectors/cloudVisionDetector.js"]
    Labels["core/labels/*"]
    Resolver["core/resources/resourceResolver.js"]
    Resources["core/resources/*"]

    Main --> App
    App --> Controller
    App --> Layout
    Controller --> Detector
    Controller --> Results
    Detector --> Cloud
    Cloud --> Labels
    Results --> Panel
    Panel --> Resolver
    Resolver --> Resources
```

依存の基本方針は、上位層から辞書を直接importせず、リゾルバとProviderを介することである。

ただし、現在のリゾルバは物体カテゴリから資源への直接対応を解決する。代表製品とPartを導入する場合は、リゾルバと表示コンポーネントの責務を拡張または分割してから移行する。

## 11. 未確認事項

- 新しい代表Product・Partデータをどのディレクトリへ配置するか
- 既存のリソースリゾルバを拡張するか、別モジュールへ分離するか
- 現行の`objectToResources`を併存させるか、段階的に置換するか
- 共通Partマスタや中間関係を将来導入するか
- 確実性・出典をどのモジュールへ配置するか
- 新しいProduct・Part表示を既存パネルへ統合するか、別コンポーネントへ分けるか
- 自動テスト対象とモジュール境界をどこまで定義するか
