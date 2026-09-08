import { resolveDisplayLabel } from "../core/labels/objectIdResolver.js";
import { resolveResourceView } from "../core/resources/resourceResolver.js";

/**
 * ============================================================
 * 選択中の物体の資源パネル（案B）
 * ============================================================
 *
 * 【このファイルの役割】
 * 物体一覧の下に、「今選んでいる物体の資源」だけを出す画面部品です。
 * 一覧のボタンに資源名を並べない、画像全体の資源一覧も出さない、
 * というのが案Bの約束です。
 *
 * 既存の「ボタンを押すと枠が選ばれる」操作に、情報を足すだけなので
 * 画面の骨格は変わりません。
 *
 * 【データを辞書から直接読まない】
 * 対応表や資源マスタは resourceResolver.js 経由でだけ参照します。
 * いまは「物体 → 資源」の直結ですが、将来「物体 → 部品 → 資源」に
 * 変わっても、resolveResourceView() の戻り値の形を保てば
 * このファイルは書き換えなくて済みます。
 *
 * 【3状態（＋種類不明）】
 *   mapped        … 対応表あり。量の多い順に資源を出す
 *   pending       … 対象だが未着手。「準備中」と出す
 *   out_of_scope  … 人・動物・植物。「対象外」と出す
 *   unknown       … objectId が無い。Vision が未知のラベルを返したとき
 *
 * 未選択のときはパネル自体を隠します。空の箱を残すと「壊れている」ように見えるためです。
 *
 * 【supplyRisk について】
 * いまは全資源が null なので、リスクのバッジは出ません。
 * resolveResources() がラベルを返すようにしてあるので、マスタを埋めた瞬間に
 * このファイルの分岐を増やさなくても表示されます。
 */

/**
 * @param {object} params
 * @param {HTMLElement} params.panelEl
 * @param {object|null} [params.selectedObject] 選択中の検出結果。未選択なら null
 */
export function renderResourcePanel({ panelEl, selectedObject = null }) {
  if (!panelEl) return;

  panelEl.innerHTML = "";

  if (!selectedObject) {
    panelEl.hidden = true;
    panelEl.removeAttribute("aria-label");
    return;
  }

  panelEl.hidden = false;
  const name = resolveDisplayLabel(selectedObject);
  const view = resolveResourceView(selectedObject.objectId);

  if (view.status === "mapped") {
    renderMapped(panelEl, name, view.resources);
    return;
  }

  if (view.status === "out_of_scope") {
    renderMessage(panelEl, {
      title: `${name} は資源の対象外です`,
      body: view.category
        ? `${view.category.labelJa}は、工業製品の資源としては扱いません。`
        : "工業製品の資源としては扱いません。",
      ariaLabel: `${name} は資源の対象外`,
    });
    return;
  }

  if (view.status === "pending") {
    renderMessage(panelEl, {
      title: `${name} の資源情報は準備中です`,
      body: view.category
        ? `${view.category.labelJa}として、今後追加する予定です。`
        : "今後追加する予定です。",
      ariaLabel: `${name} の資源情報は準備中`,
    });
    return;
  }

  renderMessage(panelEl, {
    title: "この物体の種類が未登録です",
    body: "種類を特定できなかったため、資源情報はありません。",
    ariaLabel: "種類未登録のため資源情報なし",
  });
}

function renderMapped(panelEl, name, resources) {
  panelEl.setAttribute("aria-label", `${name} に含まれる資源`);

  const title = document.createElement("p");
  title.className = "resourcePanelTitle";
  title.textContent = `${name} に含まれる資源`;
  panelEl.appendChild(title);

  if (!resources || resources.length === 0) {
    const empty = document.createElement("p");
    empty.className = "resourcePanelBody";
    empty.textContent = "登録されていますが、表示できる資源がありません。";
    panelEl.appendChild(empty);
    return;
  }

  // resolveResources() が量の多い順に並べ済み。同じ amount が連続するので
  // 走査しながら見出しを足すだけで、major → minor → trace の区画になる。
  let currentAmount = null;
  let listEl = null;

  for (const resource of resources) {
    if (resource.amount !== currentAmount) {
      currentAmount = resource.amount;
      const groupLabel = document.createElement("p");
      groupLabel.className = "resourceGroupLabel";
      groupLabel.textContent = resource.amountLabelJa;
      panelEl.appendChild(groupLabel);

      listEl = document.createElement("ul");
      listEl.className = "resourceList";
      panelEl.appendChild(listEl);
    }

    const item = document.createElement("li");
    item.className = "resourceItem";

    const nameEl = document.createElement("span");
    nameEl.className = "resourceName";
    nameEl.textContent = resource.labelJa;
    item.appendChild(nameEl);

    const meta = document.createElement("span");
    meta.className = "resourceMeta";

    if (resource.categoryLabelJa) {
      const categoryEl = document.createElement("span");
      categoryEl.textContent = resource.categoryLabelJa;
      meta.appendChild(categoryEl);
    }

    // null のときは出さない。空の「リスク：—」を置くと、未記入が欠陥に見えるため。
    if (resource.supplyRisk && resource.supplyRiskLabelJa) {
      const riskEl = document.createElement("span");
      riskEl.className = `resourceRisk resourceRisk-${resource.supplyRisk}`;
      riskEl.textContent = `供給リスク ${resource.supplyRiskLabelJa}`;
      meta.appendChild(riskEl);
    }

    if (meta.childNodes.length > 0) {
      item.appendChild(meta);
    }

    listEl.appendChild(item);
  }

  const note = document.createElement("p");
  note.className = "resourcePanelNote";
  note.textContent =
    "並びは重さの多い順です。下の方にある微量の資源でも、供給の面では重要なものがあります。";
  panelEl.appendChild(note);
}

function renderMessage(panelEl, { title, body, ariaLabel }) {
  panelEl.setAttribute("aria-label", ariaLabel);

  const titleEl = document.createElement("p");
  titleEl.className = "resourcePanelTitle";
  titleEl.textContent = title;
  panelEl.appendChild(titleEl);

  const bodyEl = document.createElement("p");
  bodyEl.className = "resourcePanelBody";
  bodyEl.textContent = body;
  panelEl.appendChild(bodyEl);
}
