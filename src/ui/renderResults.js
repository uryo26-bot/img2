import { getColorForIndex, renderBoundingBoxes } from "./renderBoundingBoxes.js";

function formatScore(score) {
  const pct = Math.max(0, Math.min(100, score * 100));
  return `${pct.toFixed(1)}%`;
}

/**
 * @param {object} params
 * @param {string|null} [params.selectedId]
 * @param {(id: string|null) => void} [params.onSelect]
 */
export function renderResults({
  canvas,
  containerEl,
  imgEl,
  listEl,
  objects,
  selectedId = null,
  onSelect,
}) {
  renderBoundingBoxes({ canvas, containerEl, imgEl, objects, selectedId });

  listEl.innerHTML = "";

  if (!objects || objects.length === 0) return;

  const sorted = [...objects].sort((a, b) => b.score - a.score);

  sorted.forEach((obj) => {
    const colorIndex = objects.indexOf(obj);
    const label = obj.labelJa || obj.labelEn;
    const isActive = selectedId === obj.id;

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
      onSelect?.(isActive ? null : obj.id);
    });

    listEl.appendChild(btn);
  });
}
