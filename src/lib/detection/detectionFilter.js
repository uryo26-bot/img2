import { isExcludedLabel } from "../../core/labels/excludedLabels.js";

// 信頼度が低い誤検出（例: 54% のノートパソコン）を除外する
export const MIN_DETECTION_SCORE = 0.58;

export function filterDetections(objects) {
  if (!objects || objects.length === 0) return [];

  return objects.filter((obj) => {
    if (isExcludedLabel(obj.labelEn)) return false;
    if ((obj.score ?? 0) < MIN_DETECTION_SCORE) return false;
    return true;
  });
}
