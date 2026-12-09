# システムアーキテクチャ

## 1. この文書の目的

この文書は、img2を構成する技術、レイヤー、モジュール、データ境界、外部APIとの接続を説明する。

主な読者は、プロジェクトを個人で開発する本人である。プロダクトの目的は [`01_product-overview.md`](./01_product-overview.md)、処理順は [`03_application-flow.md`](./03_application-flow.md)、データモデルは [`04_data-model.md`](./04_data-model.md)、各ファイルの詳細は [`05_module-reference.md`](./05_module-reference.md)を参照する。

特に、この文書では次の区別を維持する。

- 現在実装されている構成
- MVPで追加を検討する代表製品・部品・資源データ構造
- 将来の複数製品対応やサーバー・データベース構成

構想段階のアーキテクチャを、現行実装として記述しない。

## 2. システム全体像

現在のimg2は、ブラウザで動作するフロントエンドと、外部のGoogle Cloud Vision APIを中心に構成される。

```mermaid
flowchart LR
    U["利用者"]
    B["ブラウザ"]
    V["Vite開発/プレビューサーバー"]
    P["/api/vision プロキシ"]
    G["Google Cloud Vision API"]

    U --> B
    B -->|"画像選択・分析操作"| V
    B -->|"POST /api/vision/v1/images:annotate"| P
    V --> P
    P -->|"画像・APIキー付きリクエスト"| G
    G -->|"localizedObjectAnnotations"| P
    P -->|"JSONレスポンス"| B
```

現在のリポジトリには、独立したアプリケーションサーバー、永続化用データベース、認証基盤は確認できない。

物体・資源の辞書はJavaScriptのソースファイル内に保持される。[`objectTypes.js`](../src/core/labels/objectTypes.js)、[`objectToResources.js`](../src/core/resources/objectToResources.js)、[`resourceTypes.js`](../src/core/resources/resourceTypes.js)がその例である。

## 3. 技術スタック

### 3.1 JavaScript ES Modules

ブラウザのネイティブなES Modulesを使用する。ソースコードは`import`と`export`でモジュール分割され、フレームワークは使用していない。

根拠は[`package.json`](../package.json)と[`main.js`](../src/main.js)である。

ES Modulesは、ブラウザがスクリプト間の依存関係を解決し、必要なモジュールを読み込む仕組みである。React、Vue、AngularなどのUIフレームワークは確認できない。

### 3.2 HTMLとCSS

[`index.html`](../index.html)はアプリケーションのルート要素と、`src/main.js`を読み込む入口である。

画面の大部分のDOMは[`layout.js`](../src/ui/layout.js)が実行時に生成する。スタイルは[`main.css`](../src/styles/main.css)で定義される。

### 3.3 Vite

Viteは、開発サーバー、ビルド、プレビュー、APIプロキシ設定を担う。

[`package.json`](../package.json)で定義されるスクリプトは次の通りである。

| コマンド | 役割 |
|---|---|
| `npm run dev` | 開発サーバー起動 |
| `npm run build` | 本番向け静的成果物を`dist/`へ生成 |
| `npm run preview` | ビルド成果物のプレビューサーバー起動 |

Viteはビルドツール兼開発サーバーであり、現在の構成では独自バックエンドサーバーではない。

### 3.4 Google Cloud Vision API

Google Cloud Vision APIは、画像内の物体カテゴリとバウンディングボックスを検出する外部サービスである。

このアプリでは、Object Localization機能を使用する。[`CloudVisionDetector.detect()`](../src/core/detectors/cloudVisionDetector.js)が画像をリクエストし、検出結果をアプリ共通形式へ変換する。

## 4. ブラウザとモジュールの構成

ブラウザ起動時の静的な依存関係は、概ね次の通りである。

```mermaid
flowchart TD
    I["index.html"]
    M["main.js"]
    A["app/index.js"]
    C["app/controller.js"]
    S["app/state.js"]
    UI["ui/layout.js"]
    RR["ui/renderResults.js"]
    RP["ui/renderResourcePanel.js"]
    DP["core/detectors/detectorProvider.js"]
    DV["core/detectors/cloudVisionDetector.js"]
    LD["core/labels/*"]
    RD["core/resources/resourceResolver.js"]
    RM["core/resources/resourceTypes.js"]
    OR["core/resources/objectToResources.js"]

    I --> M
    M --> A
    A --> C
    A --> UI
    C --> S
    C --> DP
    C --> RR
    DP --> DV
    DV --> LD
    RR --> RP
    RP --> RD
    RD --> RM
    RD --> OR
```

矢印はモジュールの直接importや主要な呼び出し関係の例である。詳細な関数単位の依存は [`05_module-reference.md`](./05_module-reference.md)で扱う。

## 5. レイヤーごとの責務

### 5.1 起動層

[`main.js`](../src/main.js)はCSSとアプリ起動処理を読み込む入口である。

[`mountApp()`](../src/app/index.js)はルート要素を確認し、DOMレイアウトを生成し、Controllerを作成し、イベントハンドラーを登録し、初期状態を設定する。

### 5.2 app層

`app/`は、画面の操作と状態遷移を管理する。

- [`controller.js`](../src/app/controller.js): ファイル選択、分析、リセット、選択、リサイズ再描画
- [`state.js`](../src/app/state.js): 状態に応じた表示切り替え
- [`constants.js`](../src/app/constants.js): アプリ状態定数
- [`index.js`](../src/app/index.js): DOM構築とController接続の起動処理

`app/`は直接Google Vision APIを呼ばず、Detector Providerを介して検出処理を利用する。

### 5.3 ui層

`ui/`はDOMとCanvasの描画を担当する。

- [`layout.js`](../src/ui/layout.js): アプリのDOM構築とイベント登録
- [`renderResults.js`](../src/ui/renderResults.js): バウンディングボックスと一覧の描画
- [`renderBoundingBoxes.js`](../src/ui/renderBoundingBoxes.js): Canvas上の枠とラベル描画
- [`renderResourcePanel.js`](../src/ui/renderResourcePanel.js): 選択物体の資源パネル描画
- [`dom.js`](../src/ui/dom.js): 要素表示・ボタン・ローディングなどの補助処理

現在のUIは、一覧から検出枠を選択し、選択した物体の資源パネルを表示する構成である。

### 5.4 core層

`core/`はドメイン固有の処理を担当する。

- `config/`: APIエンドポイント定義
- `detectors/`: 画像認識エンジンの取得と実装
- `labels/`: 英語ラベル、物体カテゴリ、日本語表示名の解決
- `resources/`: 資源マスタ、物体―資源対応、UI向け解決
- `pipeline/`: 将来の複数データ連携形式の候補

特に、辞書を直接参照する責務はリゾルバへ集約されている。

UIや`app/`は、`objectToResources.js`や`resourceTypes.js`を直接importせず、[`resolveResourceView()`](../src/core/resources/resourceResolver.js)などの窓口を通して結果を得る。将来Product・Partを挟む場合も、このリゾルバを中心に依存関係を再編する候補がある。

### 5.5 lib層

`lib/`はドメインに依存しにくい補助処理を提供する。

- ファイル形式・サイズ検証
- 画像ロード待機・配置計算
- HTMLImageElementのBase64変換
- 信頼度・除外ラベルフィルター
- 重複検出枠の除去

たとえば、[`validateImageFile()`](../src/lib/upload/fileValidation.js)は画像ファイルが対象形式か、10MB以下かを確認する。

[`dedupeDetections()`](../src/lib/detection/dedupeDetections.js)は同じ物体種別の重複枠を除去し、検出結果を一覧化しやすくする。

### 5.6 styles層

[`main.css`](../src/styles/main.css)はレイアウト、レスポンシブ表示、アップロード領域、結果一覧、資源パネルのスタイルを定義する。

CSSはアプリケーションの状態やドメインデータを直接解決せず、UI要素の見た目と配置を担当する。

## 6. 現在のモジュール依存

主要な依存関係は次の通りである。

```mermaid
flowchart TD
    Controller["app/controller.js"]
    DetectorProvider["core/detectors/detectorProvider.js"]
    CloudVision["core/detectors/cloudVisionDetector.js"]
    LabelResolver["core/labels/*"]
    ResourceResolver["core/resources/resourceResolver.js"]
    ObjectTypes["core/labels/objectTypes.js"]
    ObjectToResources["core/resources/objectToResources.js"]
    ResourceTypes["core/resources/resourceTypes.js"]
    Render["ui/renderResults.js"]
    Panel["ui/renderResourcePanel.js"]

    Controller --> DetectorProvider
    DetectorProvider --> CloudVision
    CloudVision --> LabelResolver
    Controller --> Render
    Render --> Panel
    Panel --> ResourceResolver
    ResourceResolver --> ObjectTypes
    ResourceResolver --> ObjectToResources
    ResourceResolver --> ResourceTypes
```

### 依存の境界

- `app/`はUIの状態を管理するが、辞書データを直接解決しない。
- `ui/`は表示を担当するが、物体ラベルや資源辞書を直接importせず、オブジェクトとリゾルバを利用する。
- `core/detectors/`は検出エンジンの差し替え点を提供する。
- `core/resources/`は物体と資源の関係を担当する。
- `lib/detection/`は検出結果の共通加工を担当する。

この分離により、Google Cloud Visionから別の検出エンジンへ切り替える場合や、資源データを別保存形式へ移す場合に、影響範囲を局所化できる。

ただし、現在の分離はあくまでモジュール設計上の境界であり、完全なリポジトリ分割やマイクロサービス構成ではない。

## 7. 外部APIとの連携

### 7.1 APIエンドポイント

ブラウザが呼び出すパスは[`api.js`](../src/core/config/api.js)で`/api/vision/v1/images:annotate`と定義される。

実際のリクエスト先はGoogle Cloud Vision APIである。

```mermaid
sequenceDiagram
    participant Browser as ブラウザ
    participant Vite as Viteプロキシ
    participant Vision as Google Cloud Vision

    Browser->>Vite: POST /api/vision/v1/images:annotate
    Vite->>Vite: リクエストパスをVision APIへ変換
    Vite->>Vision: 画像とAPIキー付きリクエスト
    Vision-->>Vite: localizedObjectAnnotations
    Vite-->>Browser: JSONレスポンス
```

### 7.2 リクエスト内容

[`CloudVisionDetector.detect()`](../src/core/detectors/cloudVisionDetector.js)は、HTMLImageElementをBase64へ変換し、次の情報を送信する。

- `image.content`: 画像のBase64文字値
- `features.type`: `OBJECT_LOCALIZATION`
- `features.maxResults`: `50`

この時点では、画像をサーバーやデータベースに保存せず、1回のAPIリクエストの入力として扱う。

### 7.3 レスポンス処理

レスポンスからは次の処理を行う。

1. `localizedObjectAnnotations`を取得する。
2. 英語ラベルから`objectId`を解決する。
3. 正規化頂点からピクセル座標のバウンディングボックスを計算する。
4. 信頼度と除外ラベルでフィルターする。
5. 同一物体種別の重複枠を除去する。
6. 一覧・枠・資源パネル用の共通オブジェクトへ変換する。

APIエラーは[`parseVisionError()`](../src/core/detectors/cloudVisionDetector.js)が分類し、Controllerのエラー状態へ渡す。

## 8. APIキーの管理

Viteは起動時またはビルド時に環境変数を読み込む。[`vite.config.js`](../vite.config.js)

環境変数名は`GOOGLE_CLOUD_VISION_API_KEY`である。設定値はプロキシのリクエストURLに付与される。

```text
ブラウザ
  APIキーを直接扱わない
      ↓
Viteプロキシ
  .envからAPIキーを読み込む
      ↓
Google Cloud Vision API
```

現行リポジトリには`.env`ファイルが存在し、`.gitignore`でGit管理対象外になっている。READMEには`.env.example`へコピーする手順が記載されているが、現在の作業ツリーには`.env.example`ファイルが存在しない。

したがって、以下は区別する。

- READMEに記載されたセットアップ手順
- ソースから確認できる実際の環境変数名とVite読み込み処理

APIキー自体をフロントエンドのソースやドキュメントへ埋め込まない。

## 9. データの保存場所

現在のデータ保存場所は次の通りである。

| データ | 保存場所 | 永続化方式 |
|---|---|---|
| 物体カテゴリ・ラベル対応 | JavaScriptファイル | ソースリポジトリ内のオブジェクト |
| 資源マスタ | JavaScriptファイル | ソースリポジトリ内のオブジェクト |
| 物体と資源の対応 | JavaScriptファイル | ソースリポジトリ内のオブジェクト |
| 分析結果 | ブラウザメモリ | ページ操作中のみ |
| 選択画像 | ブラウザのObject URL | ページ操作中のみ |
| ユーザー画像のアップロード履歴 | 未実装 | 未確認 |
| データベースレコード | 未実装 | 未確認 |

ブラウザは選択画像のObject URLを保持するが、サーバーへアップロード履歴として保存する仕組みは確認できない。[`controller.js`](../src/app/controller.js)

リセット時にはObject URLを取り消し、検出結果と選択状態をクリアする。

## 10. MVPの代表製品モデル

MVPでは、スマートフォン1カテゴリの代表製品1機種について、次のデータ階層を導入する。属性と運用ルールの確定仕様は[`04_data-model.md`](./04_data-model.md)を参照する。

```mermaid
flowchart LR
    O["ObjectType / objectId"]
    P["代表Product"]
    PA["製品固有のPart"]
    PR["PartResource"]
    R["Resource"]
    S["Source"]

    O -->|"Product.objectId"| P
    P -->|"1対多 / Part.productId"| PA
    PA -->|"1対多"| PR
    PR -->|"resourceId"| R
    S -->|"Citation"| PA
    S -->|"Citation"| PR
```

このモデルは設計上の確定事項であり、現行コードに実装済みの構造ではない。MVPではPartを製品固有のデータとし、共通分類に`partType`を使う。独立した`ProductPart`は設けない。Partの資源・材料調査状況は`resourceStatus`で管理し、特定できた資源・材料のみを`PartResource`として登録する。

### 10.1 データモジュールの追加候補

実装では、次の役割が必要になる。

- ObjectTypeから代表Productへ解決する処理
- Productと製品固有Partを保持するデータ
- PartとResourceの関係（PartResource）を保持するデータ
- SourceとCitationによる出典・根拠箇所を保持するデータ
- `resourceStatus`と`resourceNote`を保持するデータ
- Product→Part→Resourceへ表示するリゾルバ
- 製品・部品・資源パネル用のUI

具体的なファイル名やクラス名は実装時に決定する。

### 10.2 既存リゾルバとの関係

現行の[`resourceResolver.js`](../src/core/resources/resourceResolver.js)は、`objectId`を受けて`objectToResources.js`と`resourceTypes.js`を解決する。

MVPモデルでは、このリゾルバに次の責務を追加する候補がある。

- `objectId`を代表Productへ解決する。
- 代表Productの製品固有Part一覧を取得する。
- 各Partの`resourceStatus`とPartResource・Resourceを取得する。
- PartおよびPartResourceのCitationをSourceへ解決する。
- UIが辞書や中間関係を直接importしなくても、表示用データを受け取れる。

ただし、現行の直接対応を維持するか、新モデルへ置き換えるかは未決定である。

### 10.3 ストレージ選択

MVPでは静的JSONまたはTypeScriptオブジェクトを暫定候補とする。具体的な保存形式、DB、現行データからの移行方法はIssue #8で決定する。

| 保存方式 | 現在の状態 | 主な利点 | 主な検討事項 |
|---|---|---|---|
| 静的JSONまたはTypeScriptオブジェクト | MVPの暫定候補 | 少量データで簡潔 | Issue #8で保存形式・検証・更新手順を決定 |
| データベース（MySQL等） | 将来候補 | 関連データの永続化・検索 | Issue #8でスキーマ、サーバー、運用を検討 |

データ保存方式の変更は、画像認識APIの構成とは別に判断する。

## 11. 将来のシステム拡張境界

将来、複数製品や複数カテゴリを扱う場合も、MVPではPartを製品固有データとし、`partType`で共通分類を示す。共通Partマスタや中間関係は、具体的な再利用・比較要件が生じた場合に再検討する。

次の機能は現在のアーキテクチャに含まれない。

- 製品ごとの厳密な部品表・完全なBOM
- 製造工程・サプライチェーン追跡
- 企業・貿易・ニュース・価格連携
- サーバー側の永続的なユーザーデータ
- 複数製品間の比較

特にサーバー側データベースや認証が必要になった時点で、現在のブラウザ中心構成を変更するかを別途判断する。

## 12. アーキテクチャ上の未確認事項

- 本番デプロイ先
- 本番環境でのAPIキー管理方法
- `.env.example`をリポジトリへ追加するか
- Issue #8で決めるProduct・Part・Resourceデータの保存形式とDB移行
- 現行の直接対応と新MVPモデルの併存または置換
- 画像認識エンジンをCloud Vision以外へ差し替えるか
- 自動テスト環境をどこまで導入するか
- 将来の複数製品対応時に共通Partマスタや中間関係が必要になるか

これらは推測で確定せず、実装判断後にこの文書へ反映する。
