import { resolveDisplayLabel } from "../core/labels/objectIdResolver.js";
import { getContainedImageMetrics } from "../lib/image/imageUtils.js";

const palette = [
  "#2563eb",
  "#16a34a",
  "#f59e0b",
  "#dc2626",
  "#7c3aed",
  "#0ea5e9",
  "#059669",
  "#db2777",
];

export function getColorForIndex(i) {
  return palette[i % palette.length];
}

function hexToRgb(hex) {
  const v = hex.replace("#", "").trim();
  const r = parseInt(v.slice(0, 2), 16);
  const g = parseInt(v.slice(2, 4), 16);
  const b = parseInt(v.slice(4, 6), 16);
  return { r, g, b };
}

function formatScore(score) {
  const pct = Math.max(0, Math.min(100, score * 100));
  return `${pct.toFixed(1)}%`;
}

/**
 * @param {object} params
 * @param {HTMLCanvasElement} params.canvas
 * @param {HTMLElement} params.containerEl
 * @param {HTMLImageElement} params.imgEl
 * @param {Array<{selectionId:string,objectId?:string|null,labelEn:string,labelJa:string|null,score:number,bbox:[number,number,number,number]}>} params.objects
 * @param {string|null} [params.selectedSelectionId] 現在選択中の selectionId（UI 用）
 */
export function renderBoundingBoxes({
  canvas,
  containerEl,
  imgEl,
  objects,
  selectedSelectionId = null,
}) {
  if (!canvas || !containerEl || !imgEl) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const { containerW, containerH, scale, offsetX, offsetY } = getContainedImageMetrics(
    containerEl,
    imgEl,
  );

  if (!containerW || !containerH) return;

  const dpr = Math.max(1, window.devicePixelRatio || 1);
  canvas.width = Math.round(containerW * dpr);
  canvas.height = Math.round(containerH * dpr);
  canvas.style.width = `${containerW}px`;
  canvas.style.height = `${containerH}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, containerW, containerH);

  if (!objects || objects.length === 0) return;

  for (let i = 0; i < objects.length; i++) {
    const obj = objects[i];
    const [x, y, w, h] = obj.bbox;

    // selectionId は UI 選択用。同じ種類の物体でも枠ごとに異なる。
    const isSelected =
      selectedSelectionId != null && obj.selectionId === selectedSelectionId;
    const isDimmed = selectedSelectionId != null && !isSelected;

    const color = getColorForIndex(i);
    const { r, g, b } = hexToRgb(color);

    const x1 = offsetX + x * scale;
    const y1 = offsetY + y * scale;
    const bw = Math.max(0, w * scale);
    const bh = Math.max(0, h * scale);
    if (bw < 1 || bh < 1) continue;

    ctx.lineWidth = isSelected ? 4 : 2;
    ctx.strokeStyle = isDimmed ? `rgba(${r}, ${g}, ${b}, 0.35)` : color;
    ctx.strokeRect(x1, y1, bw, bh);

    // objectId がある場合は種類カタログの正規表示名を使う
    const label = resolveDisplayLabel(obj);
    const labelText = `${label} ${formatScore(obj.score)}`;

    ctx.font =
      "600 13px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial";
    const textW = ctx.measureText(labelText).width;
    const padX = 8;
    const padY = 6;
    const labelH = 13 + padY * 2;

    let labelX = x1 + 2;
    let labelY = y1 - labelH - 6;

    if (labelY < 0) {
      labelY = y1 + bh + 6;
    }
    if (labelX + textW + padX * 2 > containerW) {
      labelX = containerW - (textW + padX * 2) - 2;
    }
    labelX = Math.max(2, labelX);
    labelY = Math.max(2, labelY);

    const labelAlpha = isDimmed ? 0.45 : 0.85;
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${labelAlpha})`;
    ctx.fillRect(labelX, labelY, textW + padX * 2, labelH);

    ctx.fillStyle = isDimmed ? "rgba(255,255,255,0.65)" : "rgba(255,255,255,0.98)";
    ctx.fillText(labelText, labelX + padX, labelY + padY + 13);
  }
}
