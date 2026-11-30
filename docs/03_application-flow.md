# アプリケーション処理フロー

## 1. この文書の目的

この文書は、利用者の操作から画面表示、画像認識、資源情報表示までの実行時の流れを説明する。

主な読者は、プロジェクトを個人で開発する本人である。システムの静的な構成は [`02_system-architecture.md`](./02_system-architecture.md)、データの意味と関係は [`04_data-model.md`](./04_data-model.md)、モジュールの詳細は [`05_module-reference.md`](./05_module-reference.md)を参照する。

この文書では、次の二つを分けて扱う。

- 現在実装され、ソースコードで確認できる処理フロー
- MVPで追加を検討する、代表製品・一般的な部品・資源・材料の表示フロー

将来フローは、現行フローへ実装済みの処理として混ぜない。

## 2. 起動から初期画面まで

ブラウザは[`index.html`](../index.html)を読み、ルート要素と`src/main.js`を起動する。

[`main.js`](../src/main.js)はCSSを読み込み、[`mountApp()`](../src/app/index.js)を呼び出す。

```mermaid
sequenceDiagram
    participant Browser as ブラウザ
    participant HTML as index.html
    participant Main as main.js
    participant App as app/index.js
    participant UI as ui/layout.js

    Browser->>HTML: ページを読み込む
    HTML->>Main: src/main.jsをモジュールとして読み込む
    Main->>App: mountApp(rootElement)
    App->>UI: createAppLayout(rootElement)
    UI-->>App: UI要素の参照
    App->>App: Controllerを生成
    App->>UI: イベントハンドラーを登録
    App->>App: AppState.IDLEを設定
```

[`createAppLayout()`](../src/ui/layout.js)は、アップロード領域、プレビュー領域、認識結果一覧、資源パネル、操作ボタンなどのDOM要素を生成する。

初期状態は`IDLE`である。[`AppState`](../src/app/constants.js)は次の6状態を持つ。

| 状態 | 意味 |
|---|---|
| `idle` | 初期表示。画像未選択 |
| `imageSelected` | 画像選択済み。分析開始可能 |
| `modelLoading` | Detectorの準備中 |
| `analyzing` | 画像分析中 |
| `done` | 処理完了。検出結果または検出なし |
| `error` | 入力エラーまたは処理エラー |

状態ごとの表示切り替えは[`applyAppState()`](../src/app/state.js)で行う。

## 3. 画像ファイルの選択

利用者は、ファイル選択ボタンまたはドラッグ&ドロップで画像を選択できる。

イベント登録は[`bindLayoutEvents()`](../src/ui/layout.js)で行われる。

```mermaid
flowchart LR
    A["利用者がファイルを選択"]
    B["bindLayoutEvents"]
    C["handleSelectedFile"]
    D["validateImageFile"]
    E{"検証"}
    F["エラー表示"]
    G["Object URLを生成"]
    H["プレビューへ設定"]
    I["画像ロードを待機"]
    J["IMAGE_SELECTED"]

    A --> B
    B --> C
    C --> D
    D --> E
    E -->|"失敗"| F
    E -->|"成功"| G
    G --> H
    H --> I
    I --> J
```

### 3.1 ファイル検証

[`validateImageFile()`](../src/lib/upload/fileValidation.js)は次を確認する。

- ファイルが存在するか
- サイズが10MB以下か
- MIMEタイプがJPEG、PNG、WebPか
- 拡張子が`.jpg`、`.jpeg`、`.png`、`.webp`か

MIMEタイプまたは拡張子が対象外の場合、エラーとして扱う。

検証に失敗した場合、Controllerは`ERROR`状態へ遷移し、エラー文言を表示する。

### 3.2 プレビュー作成

検証に成功した場合、[`handleSelectedFile()`](../src/app/controller.js)は次を行う。

1. 前回のObject URLがあれば`URL.revokeObjectURL()`で解放する。
2. 新しいObject URLを生成する。
3. `img`要素の`src`へ設定する。
4. 結果一覧と資源パネルをクリアする。
5. Canvasをクリアする。
6. [`ensureImageLoaded()`](../src/lib/image/imageUtils.js)で画像のロード完了を待つ。
7. 元画像の幅・高さからプレビューのアスペクト比を設定する。
8. `IMAGE_SELECTED`へ遷移する。

Object URLはブラウザ内の一時的な参照であり、サーバーへ保存する処理ではない。

## 4. 分析開始から物体検出まで

利用者が「分析を開始する」を押すと、[`analyzeImage()`](../src/app/controller.js)が実行される。

```mermaid
flowchart TD
    A["分析ボタンを押下"]
    B["ensureImageLoaded"]
    C["getDetector"]
    D["MODEL_LOADING"]
    E["ANALYZING"]
    F["detector.detect"]
    G{"検出件数"}
    H["検出結果の描画"]
    I["検出なしの完了"]
    J["API/処理エラー"]

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
    G -->|"1件以上"| H
    G -->|"0件"| I
    F -->|"例外"| J
```

### 4.1 Detectorの取得

[`getDetector()`](../src/core/detectors/detectorProvider.js)は、Cloud Vision Detectorのインスタンスをキャッシュする。

現在の実装は`CloudVisionDetector`である。将来別の画像認識エンジンへ変更する場合は、このProviderの差し替え点を利用する設計である。

### 4.2 Base64変換

[`imageElementToBase64()`](../src/lib/image/imageToBase64.js)は、HTMLImageElementをキャンバスへ描画し、JPEGのBase64文字列へ変換する。

元画像の形式や透過情報に関係なく、APIへはcanvas経由のJPEGとして送る処理である。

処理中の画像はブラウザメモリ内にある。APIへの送信後に画像履歴として保存する処理は確認できない。

### 4.3 Google Cloud Vision APIへのリクエスト

[`CloudVisionDetector.detect()`](../src/core/detectors/cloudVisionDetector.js)は、`/api/vision/v1/images:annotate`へPOSTする。

リクエストには次を含める。

- 画像のBase64文字列
- 機能種別`OBJECT_LOCALIZATION`
- 最大検出件数`50`

APIキー自体はブラウザのリクエスト引数に含めず、Viteプロキシ側で環境変数から付与する。[`vite.config.js`](../vite.config.js)

## 5. 検出結果の変換

Cloud Visionから返された`localizedObjectAnnotations`は、各項目ごとにアプリ共通オブジェクトへ変換される。

共通オブジェクトは概念上次の形である。

```js
{
  selectionId,
  objectId,
  labelEn,
  labelJa,
  score,
  bbox
}
```

ただし、これは設計上の説明であり、現在のソースにTypeScriptの型定義があることを意味しない。

### 5.1 ラベルの正規化

英語ラベルは[`resolveObjectId()`](../src/core/labels/objectIdResolver.js)で既存の`objectId`へ変換される。

例として、次の英語ラベルは既存辞書で`smartphone`へ集約される。

- `mobile phone`
- `phone`
- `smartphone`
- `cell phone`

辞書に存在しないラベルの場合、`objectId`は`null`になる。未知ラベルを推測で別の物体に割り当てることはない。

表示名は、まず`objectId`に対応する正規表示名を使用し、解決できない場合は従来の日本語辞書へフォールバックする。[`resolveDisplayLabel()`](../src/core/labels/objectIdResolver.js)

### 5.2 バウンディングボックスの計算

Cloud Visionから得られる正規化頂点を、元画像の幅・高さへ掛け、`[x, y, width, height]`へ変換する。

座標は画像のピクセル座標として扱う。画面表示時は、`object-fit: contain`による余白を考慮し、Canvas上の表示位置へ再計算する。[`getContainedImageMetrics()`](../src/lib/image/imageUtils.js)

### 5.3 検出結果のフィルター

検出結果は、まず[`filterDetections()`](../src/lib/detection/detectionFilter.js)で除外する。

除外条件は次の通りである。

- 信頼度が0.58未満
- 英語ラベルが除外ラベルに該当する

現在除外されるラベルは`person`である。[`excludedLabels.js`](../src/core/labels/excludedLabels.js)

### 5.4 重複枠の除去

フィルター後の検出結果は、[`dedupeDetections()`](../src/lib/detection/dedupeDetections.js)で重複を除去する。

重複判定は、次の条件を満たす場合に行う。

- `objectId`が同じ
- 両方とも`objectId`が`null`ではない
- バウンディングボックスのIoUが0.8以上

信頼度が高い枠を残し、重複と判定された枠を除外する。同じ物体カテゴリであっても、配置された枠が十分に重ならない場合は別の検出として残る。

閾値、ログ閾値、IoU計算の詳細は[`dedupeDetections.js`](../src/lib/detection/dedupeDetections.js)にある。

## 6. 現在の結果表示フロー

検出件数が1件以上の場合、[`renderResults()`](../src/ui/renderResults.js)が一覧とCanvas枠を描画する。

```mermaid
flowchart TD
    A["dedupe済み検出結果"]
    B["renderBoundingBoxes"]
    C["結果一覧ボタン生成"]
    D{"物体を選択"}
    E["selectionIdを選択状態へ保存"]
    F["Canvasを再描画"]
    G["選択物体を特定"]
    H["resolveResourceView"]
    I["資源パネルを描画"]

    A --> B
    A --> C
    C --> D
    D -->|"選択"| E
    E --> F
    E --> G
    G --> H
    H --> I
```

### 6.1 物体一覧とバウンディングボックス

一覧は検出スコアの降順で並べるが、Canvas上の枠は元の検出配列の順序と色を使う。

各ボタンには次を表示する。

- 正規の日本語物体名
- 信頼度パーセント

ボタンを押すと、`objectId`ではなく`selectionId`を選択状態として保存する。同じ種類の物体が複数ある場合、枠ごとに異なる選択状態を維持できる。

ウィンドウをリサイズすると、選択状態を維持したまま[`redrawResults()`](../src/app/controller.js)がCanvasと一覧を再描画する。

### 6.2 現在の資源表示

選択中の検出オブジェクトから`objectId`を取得し、[`resolveResourceView()`](../src/core/resources/resourceResolver.js)へ渡す。

リゾルバは次の4状態を返す。

| 状態 | 現在の表示 |
|---|---|
| `mapped` | 対応する資源一覧を表示 |
| `pending` | 資源情報は準備中 |
| `out_of_scope` | 資源の対象外 |
| `unknown` | 種類未登録 |

`mapped`の場合、現行の対応表と資源マスタから資源を解決し、量区分の多い順に表示する。[`resolveResources()`](../src/core/resources/resourceResolver.js)

資源の量区分は、現行では`major`、`minor`、`trace`である。これは実測重量ではなく、編集上の重量の多寡を表す。[`objectToResources.js`](../src/core/resources/objectToResources.js)

リスト掲載情報は資源マスタ側の`listed`と`riskSource`から解決し、バッジとして表示する。[`resourceTypes.js`](../src/core/resources/resourceTypes.js)

## 7. 検出なし・エラー・リセット

### 7.1 検出なし

検出件数が0件の場合、Controllerは次を行う。

- 結果一覧をクリアする。
- 資源パネルをクリアし、非表示にする。
- Canvasをクリアする。
- `DONE`状態へ遷移し、別の画像を試す文言を表示する。

### 7.2 API準備エラー

Detectorのロード前に例外が発生した場合、現行コードではAPI接続エラーとして表示する可能性がある。

具体的な判定は[`analyzeImage()`](../src/app/controller.js)の`modelLoaded`フラグを基に行う。

- `modelLoaded = false`: API接続または準備に失敗した可能性
- `modelLoaded = true`: Detector取得後の分析処理に失敗した可能性

実際のCloud Vision APIエラーはレスポンス内容とステータスから分類する。[`parseVisionError()`](../src/core/detectors/cloudVisionDetector.js)

### 7.3 リセット

[`resetAll()`](../src/app/controller.js)は次を行う。

1. Object URLを解放する。
2. プレビュー画像と代替テキストをクリアする。
3. 結果一覧と資源パネルをクリアする。
4. 検出結果と選択状態をクリアする。
5. Canvasをクリアする。
6. リサイズ時の再描画リスナーを解除する。
7. エラーとステータスメッセージをクリアする。
8. `IDLE`へ遷移する。

リセット後は、再度画像を選択できる初期画面へ戻る。

## 8. 将来のMVP表示フロー

次のフローは、MVPで追加を検討する設計案であり、現行ソースには実装されていない。

```mermaid
flowchart LR
    O["objectId = smartphone"]
    P["代表Product"]
    PA["一般的なPart一覧"]
    R["Resource・材料"]
    V["製品・部品・資源パネル"]

    O -->|"representativeProduct"| P
    P -->|"調査基準として一般的なPart一覧を参照"| PA
    PA -->|"対応候補のResource・材料を参照"| R
    R --> V
```

将来の処理では、次を追加する。

1. Cloud Visionでスマートフォンを認識する。
2. `objectId`を代表Productへ解決する。
3. 代表Productに紐づく一般的なPart一覧を取得する。
4. 各Partに対応するResource・材料を取得する。
5. 製品情報、部品一覧、各部品の資源・材料を表示する。

Productは厳密な部品表（BOM）の所有者ではない。代表製品の調査資料を基に、利用者へ伝える一般的な部品構成を表示する。

したがって、将来の表示は次の区別を設ける。

- 代表製品の資料で確認できた部品
- 複数資料から一般的な構成として確認できた部品
- 一般的には使われるが代表製品での使用は確認できていない部品
- 調査中または未確認

具体的なフィールド名や状態名は[`04_data-model.md`](./04_data-model.md)で検討する。

## 9. 現行フローと将来フローの差分

| 処理項目 | 現在の実装 | 将来のMVP |
|---|---|---|
| 物体認識 | Cloud Visionから`objectId`を生成 | 同じ認識フローを維持 |
| スマートフォン解決 | `objectId = smartphone`を資源辞書へ直接渡す | `objectId`から代表Productへ解決 |
| 製品情報 | 未実装 | 選定した代表製品の基本情報を表示候補 |
| 部品一覧 | 未実装 | 代表的な一般Part一覧を表示 |
| 部品と資源の対応 | 未実装 | 各PartからResource・材料へ解決 |
| 資源パネル | `objectId`から直接資源一覧を表示 | 製品・部品・資源の階層を表示 |
| 確実性・出典 | 現行モデルでは未実装 | 部品・資源ごとの確認状態と出典を検討 |

表の「未実装」は、ソースコード上にモジュールや表示処理が確認できないことを意味する。

## 10. 将来フローで維持する現在の処理

将来のMVPへ移行しても、次の処理を維持できる候補がある。

- ファイル形式・サイズの検証
- Object URLを使ったプレビュー
- Cloud Vision APIによる物体認識
- `selectionId`による検出枠と一覧項目の選択
- 信頼度フィルター
- 重複枠除去
- リサイズ時のバウンディングボックス再描画
- エラー・リセット・状態遷移
- Resourceマスタの基本情報

候補である理由は、移行方式が現行データの併存か段階的置換かまだ未決定だからである。

## 11. 処理フロー上の未確認事項

- 代表スマートフォン製品を選定後、画面上の表現をどう示すか
- `objectId = smartphone`を代表Productへ解決する処理をどこに配置するか
- 部品一覧と資源一覧を一つのパネルで表示するか、段階的に展開するか
- 未確認・推定・出典確認済みの部品や資源をどの状態で表示するか
- 現行の`objectToResources`を併存させるか、スマートフォンだけ置換するか
- 画像に写った実機種と代表製品を区別する注意表示をどのタイミングで出すか
- 検出なし、代表製品未設定、部品未調査をどの画面状態として区別するか

これらは推測せず、データモデルとモジュール設計が確定した時点で反映する。
