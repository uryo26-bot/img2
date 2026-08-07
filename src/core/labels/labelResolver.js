import { objectLabelsJa } from "./objectLabelsJa.js";
import { visionLabelsJa } from "./visionLabelsJa.js";

function normalizeLabel(label) {
  return (label || "").toLowerCase().trim();
}

/**
 * 英語ラベルを日本語の一般名に変換する。見つからなければ null。
 */
export function resolveLabelJa(labelEn) {
  const normalized = normalizeLabel(labelEn);
  if (!normalized) return null;

  if (visionLabelsJa[normalized]) return visionLabelsJa[normalized];
  if (objectLabelsJa[normalized]) return objectLabelsJa[normalized];

  for (const [key, value] of Object.entries(visionLabelsJa)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return value;
    }
  }

  for (const [key, value] of Object.entries(objectLabelsJa)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return value;
    }
  }

  return null;
}
