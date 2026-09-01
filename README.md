# Img2Obj

画像をアップロードすると、画像内に含まれる物体を認識し、バウンディングボックスと日本語の物体名一覧を表示する Web アプリのプロトタイプです。

商用サービスではなく、アイデアが Web サイトとして実現可能かを検証するための MVP です。

## 主な機能

- 画像のアップロード（クリック選択 / ドラッグ＆ドロップ）
- Google Cloud Vision API による物体認識
- 認識結果のバウンディングボックス表示
- 日本語の一般的な物体名での一覧表示
- 信頼度（パーセント）の表示
- レスポンシブ対応
- ウィンドウリサイズ時のバウンディングボックス再描画

## 使用技術

- Vite
- HTML / CSS / JavaScript（ES Modules）
- Google Cloud Vision API（Object Localization）

フレームワーク（React / Vue など）や TypeScript は使用していません。

## セットアップ方法

### 1. 依存関係のインストール

```bash
npm install
```

### 2. Google Cloud Vision API の準備

1. [Google Cloud Console](https://console.cloud.google.com/) でプロジェクトを作成
2. **Cloud Vision API** を有効化
3. **認証情報** から API キーを作成

### 3. API キーの設定

プロジェクト直下に `.env` を作成し、API キーを設定します（`.env` は `.gitignore` 済みです）。

```env
GOOGLE_CLOUD_VISION_API_KEY=your_api_key_here
```

これだけでローカル開発環境から利用できます。API キーは Vite の開発サーバーがプロキシ経由で付与するため、ブラウザ上の JavaScript には含まれません。

### 403 エラーが出る場合

「APIキーが無効」と表示されても、キー自体は正しくて **Google Cloud 側の設定不足** のことが多いです。

1. [Cloud Vision API](https://console.cloud.google.com/apis/library/vision.googleapis.com) を有効化する
2. [認証情報](https://console.cloud.google.com/apis/credentials) で API キーを開き、**API の制限** に「Cloud Vision API」が含まれているか確認する（テスト中は「制限なし」でも可）
3. プロジェクトで **請求（Billing）** が有効か確認する（無料枠あり）
4. `.env` 変更後は `npm run dev` を **再起動** する

## 起動方法

```bash
npm run dev
```

ブラウザで表示された URL（通常は `http://localhost:5173`）にアクセスしてください。

## ビルド方法

```bash
npm run build
```

ビルド成果物は `dist/` に出力されます。プレビューする場合:

```bash
npm run preview
```

`npm run preview` でも `.env` の API キーを使ってプロキシ経由で Vision API を呼び出します。

## ファイル構成

```
img2obj/
  .gitignore
  index.html
  package.json
  package-lock.json
  vite.config.js                # Vite 設定（Vision API プロキシ含む）
  README.md
  src/
    main.js                     # エントリーポイント
    styles/
      main.css                  # スタイル
    app/                        # アプリケーション制御
      index.js                  # mountApp（起動）
      controller.js             # 画像選択・分析・リセット
      constants.js              # 画面状態の定数
      state.js                  # 状態に応じた UI 更新
    ui/                         # 見た目・描画
      layout.js                 # DOM 構築とイベント登録
      dom.js                    # DOM 操作ヘルパー
      renderBoundingBoxes.js    # バウンディングボックス描画
      renderResults.js          # 検出結果一覧の描画
    core/                       # ドメインの中核
      config/
        api.js                  # Vision API エンドポイント定義
      detectors/
        detectorProvider.js     # 画像認識の差し替えポイント
        cloudVisionDetector.js  # Cloud Vision による検出
      labels/
        objectTypes.js          # 種類 ID（objectId）と正規表示名
        labelEnToObjectId.js    # labelEn → objectId の 1 対 1 辞書
        objectIdResolver.js     # objectId / 表示名の解決
        visionLabelsJa.js       # Vision ラベルの日本語フォールバック
        objectLabelsJa.js       # COCO 系ラベルの日本語フォールバック
        excludedLabels.js       # 除外ラベル（例: person）
        labelResolver.js        # labelEn → 日本語名の解決
      pipeline/
        createPipelineData.js   # Object → Source → News 用データ形式
    lib/                        # 再利用可能なユーティリティ
      upload/
        fileValidation.js       # アップロード画像の検証
      image/
        imageUtils.js           # 画像読み込み・レイアウト補助
        imageToBase64.js        # 画像の Base64 変換
      detection/
        detectionFilter.js      # 除外ラベル・低スコアのフィルタ
```

ローカル専用の `.env`（API キー）はリポジトリに含めません。

### フォルダの役割

| フォルダ | 役割 |
|---|---|
| `app/` | 画面の流れ・状態管理 |
| `ui/` | DOM と Canvas 描画 |
| `core/` | 画像認識・objectId / ラベル・将来パイプライン |
| `lib/` | 汎用的な補助機能 |
| `styles/` | CSS |

## 画像認識の仕組み

1. ユーザーが画像を選択する
2. 画像を Base64 に変換する
3. Vite プロキシ経由で Google Cloud Vision API（`OBJECT_LOCALIZATION`）を呼び出す
4. `labelEn` を `core/labels/labelEnToObjectId.js` で種類 ID（`objectId`）に正規化する
5. `objectId` があれば `objectTypes.js` の正規表示名を使い、なければ従来の日本語辞書へフォールバックする
6. `lib/detection/detectionFilter.js` でフィルタリングする
7. Canvas 上にバウンディングボックスを描画し、一覧を表示する

検出結果は以下の形式でアプリ内で統一しています。

```js
{
  selectionId: "一意なID", // UI の選択・枠ハイライト用（分析ごとに変わる一時 ID）
  objectId: "smartphone",  // 種類 ID。未登録ラベルは null
  labelEn: "Mobile phone",
  labelJa: "スマートフォン",
  score: 0.963,
  bbox: [x, y, width, height]
}
```

`selectionId` は画面操作のための識別子です。物体の種類を表す値ではなく、資源辞書などの検索キーでもありません。同じ種類の物体が画像内に複数あっても、枠ごとに異なる `selectionId` が付きます。

`objectId` は種類を表す安定した ID で、サイト内表記と内部の物体データの親になります。`visionLabelsJa.js` にある Cloud Vision ラベルはすべて `labelEn → objectId` 辞書に対応済みです（別名は同じ `objectId` に集約）。UI の表示名は `objectId` カタログの正規名を優先し、未登録時のみ従来の日本語辞書へフォールバックします。

将来的なパイプライン拡張を見据え、データは次の形式で扱える設計です。

```js
{
  objects: [],
  sources: [],
  news: []
}
```

現時点では `objects` のみを利用しています（`createPipelineData` の戻り値は未使用）。

## 対応画像形式

- JPEG（`.jpg`, `.jpeg`）
- PNG（`.png`）
- WebP（`.webp`）
- 最大ファイルサイズ: 10MB

## 現在の制限

- Google Cloud Vision API の利用には API キーと課金設定が必要です（無料枠あり）
- ローカル開発・プレビューは Vite プロキシ経由でのみ API を呼び出します
- 静的ホスティングのみへのデプロイ時は、別途 API プロキシサーバーが必要です
- 認識精度は画像の内容・画質・照明条件に依存します
- 商品名やブランド名ではなく、一般的な物体名で表示します
- 「人（person）」は `core/labels/excludedLabels.js` で除外しています
- 信頼度 58% 未満の検出結果は誤検出対策のため除外しています（`lib/detection/detectionFilter.js`）

## Detector Provider を差し替える方法

別の画像認識 API へ切り替える場合は、主に以下を変更します。

1. `src/core/detectors/` に新しい Detector クラスを追加する
2. `detect(imageElement)` を実装し、返り値をアプリ共通形式に揃える
3. `src/core/detectors/detectorProvider.js` で返す Detector を差し替える

UI 側（`app/`）から Vision API を直接呼び出す必要はありません。

## 今後の拡張案

- **Obj2Source**: 認識した物体から関連する資源・素材を取得
- **Source2News**: 資源・素材から関連ニュースを取得
- Unity / AR デバイスとの連携
- 認識結果のエクスポート機能
- 複数画像の一括分析

処理パイプラインの想定:

```
Image → Object → Source → News
```
