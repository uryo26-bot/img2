import { VISION_API_ENDPOINT } from "../config/api.js";
import { resolveLabelJa } from "../labels/labelResolver.js";
import { resolveObjectId, resolveObjectLabelJa } from "../labels/objectIdResolver.js";
import { imageElementToBase64 } from "../../lib/image/imageToBase64.js";
import { filterDetections } from "../../lib/detection/detectionFilter.js";
import { dedupeDetections } from "../../lib/detection/dedupeDetections.js";

/**
 * 画面上で「どの検出枠／一覧項目を選んだか」を区別するための一時 ID を作る。
 * 物体の種類（例: smartphone）や資源辞書のキーではない。
 * 分析のたびに新しく生成され、永続保存も想定しない。
 */
function createSelectionId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `selection_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

// 検出枠の座標を正規化された頂点から画像の幅と高さに合わせて計算する
function normalizedVerticesToBbox(vertices, imageWidth, imageHeight) {
  const xs = vertices.map((v) => v.x ?? 0);
  const ys = vertices.map((v) => v.y ?? 0);

  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const maxX = Math.max(...xs);
  const maxY = Math.max(...ys);

  return [
    minX * imageWidth,
    minY * imageHeight,
    (maxX - minX) * imageWidth,
    (maxY - minY) * imageHeight,
  ];
}

// 画像認識APIのエラーを分類する
function parseVisionError(data, status) {
  const message = data?.error?.message || "";
  const reason = data?.error?.details?.find((d) => d.reason)?.reason || "";

  if (reason === "API_KEY_SERVICE_BLOCKED") {
    return "Cloud Vision API が有効化されていないか、APIキーの「APIの制限」で Cloud Vision API が許可されていません。Google Cloud Console で Vision API を有効化し、キーの制限を確認してください。";
  }

  if (status === 403 && message.includes("blocked")) {
    return "Cloud Vision API へのアクセスがブロックされています。Vision API の有効化と API キーの制限設定を確認してください。";
  }

  // Google は「キーが無い」と「キーはあるが無効」をどちらも 400 で返し、
  // メッセージに API key と書くため、以前は両方を「未設定」と誤訳していました。
  const lower = message.toLowerCase();
  if (reason === "API_KEY_INVALID" || lower.includes("api key not found") || lower.includes("api key not valid")) {
    return "Google Cloud Vision API キーが無効か、削除されています。.env のキーを Google Cloud Console の認証情報と照合し、必要なら新しいキーを発行してください。";
  }

  if (status === 403) {
    return "Google Cloud Vision API キーが無効です。.env のキーと Google Cloud Console の設定を確認してください。";
  }

  if (status === 400 && (lower.includes("missing") || lower.includes("api key not provided")) && lower.includes("api key")) {
    return "Google Cloud Vision API キーが設定されていません。.env を作成し、開発サーバーを再起動してください。";
  }

  if (message) {
    return "画像認識APIでエラーが発生しました。設定を確認してください。";
  }

  return "画像認識APIでエラーが発生しました。";
}

// 画像認識APIを使用して物体を検出する
export class CloudVisionDetector {
  constructor() {
    this._ready = false;
  }

  async load() {
    this._ready = true;
    return this;
  }

  /**
   * @param {HTMLImageElement} imageElement
   * @returns {Promise<Array<{selectionId:string,objectId:string|null,labelEn:string,labelJa:string|null,score:number,bbox:[number,number,number,number]}>>}
   */
  async detect(imageElement) {
    if (!this._ready) {
      await this.load();
    }

    const width = imageElement.naturalWidth || imageElement.width;
    const height = imageElement.naturalHeight || imageElement.height;
    const base64 = await imageElementToBase64(imageElement);

    const response = await fetch(VISION_API_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requests: [
          {
            image: { content: base64 },
            features: [{ type: "OBJECT_LOCALIZATION", maxResults: 50 }],
          },
        ],
      }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const error = new Error(parseVisionError(data, response.status));
      console.error("Cloud Vision API error:", data);
      throw error;
    }

    const annotations = data?.responses?.[0]?.localizedObjectAnnotations ?? [];

    if (data?.responses?.[0]?.error) {
      console.error("Cloud Vision API error:", data.responses[0].error);
      throw new Error("画像認識APIでエラーが発生しました。設定を確認してください。");
    }

    const objects = annotations.map((item) => {
      const labelEn = item.name || "unknown";
      const vertices = item.boundingPoly?.normalizedVertices ?? [];
      const bbox = normalizedVerticesToBbox(vertices, width, height);
      // objectId: 種類 ID（資源辞書キー候補）。selectionId とは別。
      const objectId = resolveObjectId(labelEn);
      // 表示名は objectId カタログを優先し、未登録時のみ従来の日本語辞書へフォールバック
      const labelJa = resolveObjectLabelJa(objectId) ?? resolveLabelJa(labelEn);

      // 核になる変換処理（検出結果をUIで表示するためのデータ形式に変換）→この先の機能追加ではこのreturnをもとに機能を追加していく
      //selectionId: UI の選択・枠ハイライト用（種類 ID / 辞書キーではない）
      //objectId: 種類 ID（資源辞書キー候補）。selectionId とは別。
      //labelEn: 英語ラベル
      //labelJa: 日本語ラベル
      //score: スコア
      //bbox: 検出枠の座標
      return {
        // selectionId: UI の選択・枠ハイライト用（種類 ID / 辞書キーではない）
        selectionId: createSelectionId(),
        objectId,
        labelEn,
        labelJa,
        score: item.score ?? 0,
        bbox,
      };
    });

    // 後処理は 2 段階に分けている。
    // 1. filterDetections: 1 件ずつ見て「出すか出さないか」を決める（信頼度・除外ラベル）
    // 2. dedupeDetections: 配列全体を見比べて「同じ物体の重複枠」を 1 件にまとめる
    // 見る単位が違う処理なので関数を分けている。
    // 先にフィルタを通すのは、除外済みの枠を重なり計算の対象から外して比較回数を減らすため。
    const filtered = filterDetections(objects);
    return dedupeDetections(filtered);
  }
}
