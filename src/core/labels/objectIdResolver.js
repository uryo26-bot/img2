import { objectCategories } from "./objectCategories.js";
import { labelEnToObjectId } from "./labelEnToObjectId.js";
import { objectTypes } from "./objectTypes.js";

function normalizeLabel(label) {
  return (label || "").toLowerCase().trim();
}

/**
 * labelEn から種類 ID（objectId）を解決する。未登録なら null。
 * 完全一致のみ（1 対 1 辞書）。曖昧マッチはしない。
 */
export function resolveObjectId(labelEn) {
  const normalized = normalizeLabel(labelEn);
  if (!normalized) return null;
  return labelEnToObjectId[normalized] ?? null;
}

/**
 * objectId から UI 用の日本語表示名を返す。未定義なら null。
 */
export function resolveObjectLabelJa(objectId) {
  if (!objectId) return null;
  return objectTypes[objectId]?.labelJa ?? null;
}

/**
 * objectId からカテゴリ情報を返す。未登録なら null。
 *
 * UI や資源リゾルバが objectCategories / objectTypes を直接 import しなくて済むようにする。
 * category は資源の継承には使わず、フォールバック文言・グルーピング・作業順のメタデータだけです。
 *
 * @returns {{ categoryId: string, labelJa: string, resourceMappable: boolean }|null}
 */
export function resolveObjectCategory(objectId) {
  if (!objectId) return null;
  const categoryId = objectTypes[objectId]?.category;
  if (!categoryId) return null;
  const category = objectCategories[categoryId];
  if (!category) return null;
  return {
    categoryId,
    labelJa: category.labelJa,
    resourceMappable: category.resourceMappable,
  };
}

/**
 * 検出結果の表示名。objectId があればその正規名、なければ従来の labelJa / labelEn。
 */
export function resolveDisplayLabel(obj) {
  if (!obj) return "unknown";
  const fromObjectId = resolveObjectLabelJa(obj.objectId);
  if (fromObjectId) return fromObjectId;
  return obj.labelJa || obj.labelEn || "unknown";
}
