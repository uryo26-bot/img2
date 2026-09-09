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

`.env.example` をコピーして `.env` を作成し、API キーを設定します。

```bash
cp .env.example .env
```

`.env` の例:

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
  .env.example
  index.html
  package.json
  vite.config.js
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
      renderBoundingBoxes.js
      renderResults.js
    core/                       # ドメインの中核
      config/
        api.js
      detectors/
        detectorProvider.js     # 画像認識の差し替えポイント
        cloudVisionDetector.js
      labels/
        objectTypes.js          # 種類 ID（objectId）と正規表示名
        labelEnToObjectId.js    # labelEn → objectId の 1 対 1 辞書
        objectIdResolver.js     # objectId / 表示名の解決
        objectLabelsJa.js
        visionLabelsJa.js
        excludedLabels.js
        labelResolver.js
      pipeline/
        createPipelineData.js   # Object → Source → News 用データ形式
    lib/                        # 再利用可能なユーティリティ
      upload/
        fileValidation.js
      image/
        imageUtils.js
        imageToBase64.js
      detection/
        detectionFilter.js
        dedupeDetections.js       # 同じ物体に付いた重複枠を 1 件にまとめる
```

### フォルダの役割

| フォルダ | 役割 |
|---|---|
| `app/` | 画面の流れ・状態管理 |
| `ui/` | DOM と Canvas 描画 |
| `core/` | 画像認識・ラベル・将来パイプライン |
| `lib/` | 汎用的な補助機能 |
| `styles/` | CSS |

## 画像認識の仕組み

1. ユーザーが画像を選択する
2. 画像を Base64 に変換する
3. Vite プロキシ経由で Google Cloud Vision API（`OBJECT_LOCALIZATION`）を呼び出す
4. `labelEn` を `core/labels/labelEnToObjectId.js` で種類 ID（`objectId`）に正規化する
5. `objectId` があれば `objectTypes.js` の正規表示名を使い、なければ従来の日本語辞書へフォールバックする
6. `lib/detection/detectionFilter.js` で信頼度・除外ラベルによるフィルタリングをする
7. `lib/detection/dedupeDetections.js` で同じ物体に付いた重複枠を 1 件にまとめる
8. Canvas 上にバウンディングボックスを描画し、一覧を表示する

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

`objectId` は種類を表す安定した ID です。`visionLabelsJa.js` にある Cloud Vision ラベルはすべて `labelEn → objectId` 辞書に対応済みです（別名は同じ `objectId` に集約）。UI の表示名は `objectId` カタログの正規名を優先します。

将来的なパイプライン拡張を見据え、データは次の形式で扱える設計です。

```js
{
  objects: [],
  sources: [],
  news: []
}
```

現時点では `objects` のみを利用しています。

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
- 同じ種類の枠が IoU 0.8 以上で重なっている場合、信頼度の高い 1 件だけを残します（`lib/detection/dedupeDetections.js`）
- マグカップ・ティーカップは「コップ」に統合しています（後述）

## 物体の粒度についての方針

物体認識で判別できるのは形状と用途までで、材質は画像からは決まりません。同じ見た目のコップでもガラス・陶器・ステンレスがあり、これは認識エンジンを変えても解決しません。

そのため `cup` と `mug` のように「資源（材質）の観点では区別できない種類」は分けず、粗いほうへ統合しています。細かく分けても資源の確定には近づかず、「マグカップと判定されたから陶器」という根拠のない断定を生むだけだからです。材質はユーザーに選んでもらう前提で設計しています。

物体の粒度は Cloud Vision が返すラベルの粒度ではなく、**資源辞書が意味のある区別をできる単位**に合わせる、というのが方針です。

なお `desk`（机）と `table`（テーブル）も同じ理由で統合の候補ですが、現時点では分けたままにしています。

## 重複検出の除去について

Cloud Vision は 1 つの物体に対して、粒度の違うラベルをそれぞれ別の枠として返すことがあります。仕様であり、後処理をしない限り解消しません。

例（マグカップが 1 個だけ写った写真）:

```
コップ 76.8% / マグカップ 66.0% / コップ 59.0%   ← 3 件とも同じマグカップの枠
```

これを次の 2 段構えで 1 件にまとめています。片方だけでは重複は消えません。

1. **ラベルの統合**（`core/labels/labelEnToObjectId.js`）— `Mug` を `cup` に寄せ、粒度違いを同じ `objectId` に揃える
2. **枠の重なりによる除去**（`lib/detection/dedupeDetections.js`）— 同じ `objectId` かつ IoU 0.8 以上なら信頼度の高いほうを残す

IoU のしきい値 0.8 は意図的に厳しめです。本当にコップが 2 個並んで写っている画像で片方を誤って消す事故を避けるためで、逆に枠が数ピクセルずれた重複は素通りします。

重複が消えないときは、DevTools のログレベルを **Verbose** にすると `[dedupe]` から始まるログに実測の IoU が出ます。しきい値に届かなかった「惜しい重なり」も記録されるので、勘で値を下げずに調整できます。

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
