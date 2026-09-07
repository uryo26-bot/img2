import { resolveDisplayLabel } from "../core/labels/objectIdResolver.js";
import { getColorForIndex, renderBoundingBoxes } from "./renderBoundingBoxes.js";
import { renderResourcePanel } from "./renderResourcePanel.js";

/**
 * 認識結果の一覧と枠、および選択中物体の資源パネルを描画する。
 * 資源は案Bどおり一覧には出さず、選択時だけ panelEl に出す。
 */

function formatScore(score) {
  const pct = Math.max(0, Math.min(100, score * 100));
  return `${pct.toFixed(1)}%`;
}

/**
 * @param {object} params
 * @param {string|null} [params.selectedSelectionId] 現在選択中の selectionId（UI 用）
 * @param {(selectionId: string|null) => void} [params.onSelect]
 * @param {HTMLElement} [params.panelEl] 選択中物体の資源パネル
 */
export function renderResults({
  canvas,
  containerEl,
  imgEl,
  listEl,
  panelEl,
  objects,
  selectedSelectionId = null,
  onSelect,
}) {
  renderBoundingBoxes({
    canvas,
    containerEl,
    imgEl,
    objects,
    selectedSelectionId,
  });

  listEl.innerHTML = "";

  if (!objects || objects.length === 0) {
    renderResourcePanel({ panelEl, selectedObject: null });
    return;
  }

  const sorted = [...objects].sort((a, b) => b.score - a.score);

  sorted.forEach((obj) => {
    const colorIndex = objects.indexOf(obj);
    // objectId がある場合は種類カタログの正規表示名を使う
    const label = resolveDisplayLabel(obj);
    // selectionId は枠・一覧の選択照合用。物体の種類を表す値ではない。
    const isActive = selectedSelectionId === obj.selectionId;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "objectBtn";
    if (isActive) btn.classList.add("active");
    btn.style.setProperty("--object-color", getColorForIndex(colorIndex));
    btn.setAttribute("aria-pressed", isActive ? "true" : "false");
    btn.setAttribute("aria-label", `${label}、信頼度 ${formatScore(obj.score)}`);

    const labelSpan = document.createElement("span");
    labelSpan.className = "objectBtnLabel";
    labelSpan.textContent = label;

    const scoreSpan = document.createElement("span");
    scoreSpan.className = "objectBtnScore";
    scoreSpan.textContent = formatScore(obj.score);

    btn.appendChild(labelSpan);
    btn.appendChild(scoreSpan);

    btn.addEventListener("click", () => {
      onSelect?.(isActive ? null : obj.selectionId);
    });

    listEl.appendChild(btn);
  });

  // 資源パネルは「今選んでいる1件」だけを対象にする（案B）。
  // 同じ objectId が複数枠あっても、枠の選択（selectionId）に追従する。
  const selectedObject =
    selectedSelectionId == null
      ? null
      : objects.find((obj) => obj.selectionId === selectedSelectionId) ?? null;
  renderResourcePanel({ panelEl, selectedObject });
}
