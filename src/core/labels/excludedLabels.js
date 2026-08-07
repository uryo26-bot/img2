// 検出結果から除外する物体（英語ラベル）
export const excludedLabelEn = [
  "person",
];

function normalizeLabel(label) {
  return (label || "").toLowerCase().trim();
}

export function isExcludedLabel(labelEn) {
  const normalized = normalizeLabel(labelEn);
  if (!normalized) return false;

  return excludedLabelEn.some((excluded) => {
    const key = excluded.toLowerCase();
    return normalized === key || normalized.includes(key) || key.includes(normalized);
  });
}
