/**
 * アプリの DOM 構造を組み立て、操作対象の要素参照を返す。
 * @param {HTMLElement} rootEl
 */
export function createAppLayout(rootEl) {
  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = "image/jpeg,image/png,image/webp";
  fileInput.style.display = "none";

  const statusMessage = document.createElement("div");
  statusMessage.className = "statusLine";
  statusMessage.setAttribute("aria-live", "polite");
  statusMessage.setAttribute("aria-atomic", "true");

  const errorAlert = document.createElement("div");
  errorAlert.className = "alert";
  errorAlert.style.display = "none";
  errorAlert.setAttribute("role", "alert");

  const header = document.createElement("header");
  header.className = "topbar container";
  header.innerHTML = `
    <div class="brand">
      <div class="logo" aria-hidden="true"></div>
      <div>
        <div class="brandTitle">
          <h1>Img2Obj</h1>
          <span class="badge">Prototype</span>
        </div>
        <p class="subtitle">画像から物体名を推定する</p>
      </div>
    </div>
  `;

  const main = document.createElement("main");
  main.className = "container";

  const card = document.createElement("section");
  card.className = "card mainCard";
  card.setAttribute("aria-label", "物体認識プロトタイプ");

  const uploadCard = document.createElement("section");
  uploadCard.className = "uploadWrap";
  uploadCard.id = "uploadCard";

  const dropArea = document.createElement("div");
  dropArea.className = "dropArea";
  dropArea.tabIndex = 0;
  dropArea.setAttribute("role", "button");
  dropArea.setAttribute("aria-label", "画像を選択。クリックまたはドラッグ＆ドロップしてください。");
  dropArea.innerHTML = `
    <div class="dropIcon" aria-hidden="true">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 5v14"></path>
        <path d="M19 12H5"></path>
      </svg>
    </div>
    <p class="dropTitle">分析する画像を選択</p>
    <p class="dropHelp">クリックまたはドラッグ＆ドロップ</p>
    <p class="fileHint">JPEG / PNG / WebP、最大10MB</p>
    <button type="button" class="btn primary" style="min-width: 200px; margin-top: 4px;">
      ファイル選択
    </button>
  `;
  uploadCard.appendChild(dropArea);

  const previewCard = document.createElement("section");
  previewCard.className = "previewCard uploadWrap";
  previewCard.style.display = "none";
  previewCard.id = "previewCard";

  const previewArea = document.createElement("div");
  previewArea.className = "previewArea";

  const previewInner = document.createElement("div");
  previewInner.className = "previewAreaInner";

  const previewAspect = document.createElement("div");
  previewAspect.style.display = "none";

  const previewImg = document.createElement("img");
  previewImg.className = "previewImg";
  previewImg.alt = "";

  const bboxCanvas = document.createElement("canvas");
  bboxCanvas.className = "bboxCanvas";
  bboxCanvas.setAttribute("aria-hidden", "true");

  previewInner.appendChild(previewAspect);
  previewInner.appendChild(previewImg);
  previewInner.appendChild(bboxCanvas);
  previewArea.appendChild(previewInner);
  previewCard.appendChild(previewArea);

  const btnRow = document.createElement("div");
  btnRow.className = "btnRow";

  const analyzeBtn = document.createElement("button");
  analyzeBtn.className = "btn primary";
  analyzeBtn.type = "button";
  analyzeBtn.textContent = "分析を開始する";
  analyzeBtn.disabled = true;

  const changeBtn = document.createElement("button");
  changeBtn.className = "btn";
  changeBtn.type = "button";
  changeBtn.textContent = "画像を変更";

  const resetBtn = document.createElement("button");
  resetBtn.className = "btn danger";
  resetBtn.type = "button";
  resetBtn.textContent = "リセット";

  btnRow.appendChild(analyzeBtn);
  btnRow.appendChild(changeBtn);
  btnRow.appendChild(resetBtn);
  previewCard.appendChild(btnRow);

  const resultsSection = document.createElement("section");
  resultsSection.style.display = "none";
  resultsSection.className = "resultsSection";
  resultsSection.id = "resultsSection";

  const resultsTitle = document.createElement("p");
  resultsTitle.className = "resultsTitle";
  resultsTitle.textContent = "認識した物体";

  const resultsList = document.createElement("div");
  resultsList.className = "resultsList";
  resultsList.setAttribute("role", "group");
  resultsList.setAttribute("aria-label", "認識結果一覧");

  // 案B: 資源は一覧には並べず、物体を選んだときだけこのパネルに出す。
  // 未選択時は hidden。中身の組み立ては renderResourcePanel.js が担当する。
  const resourcePanel = document.createElement("aside");
  resourcePanel.className = "resourcePanel";
  resourcePanel.id = "resourcePanel";
  resourcePanel.hidden = true;
  resourcePanel.setAttribute("aria-live", "polite");

  resultsSection.appendChild(resultsTitle);
  resultsSection.appendChild(resultsList);
  resultsSection.appendChild(resourcePanel);
  previewCard.appendChild(resultsSection);

  const statusWrap = document.createElement("section");
  statusWrap.className = "uploadWrap";
  statusWrap.style.paddingTop = "0";
  statusWrap.appendChild(statusMessage);
  statusWrap.appendChild(errorAlert);

  card.appendChild(statusWrap);
  card.appendChild(uploadCard);
  card.appendChild(previewCard);
  main.appendChild(card);

  const footer = document.createElement("footer");
  footer.className = "footer container";
  footer.textContent = "Img2Obj — Image to Object Prototype";

  rootEl.innerHTML = "";
  rootEl.appendChild(fileInput);
  rootEl.appendChild(header);
  rootEl.appendChild(main);
  rootEl.appendChild(footer);

  return {
    fileInput,
    dropArea,
    statusMessage,
    errorAlert,
    uploadCard,
    previewCard,
    previewInner,
    previewAspect,
    previewImg,
    bboxCanvas,
    resultsSection,
    resultsList,
    resourcePanel,
    analyzeBtn,
    changeBtn,
    resetBtn,
  };
}

/**
 * レイアウト要素にイベントリスナーを登録する。
 * @param {object} refs
 * @param {object} handlers
 */
export function bindLayoutEvents(refs, handlers) {
  const { fileInput, dropArea, analyzeBtn, changeBtn, resetBtn } = refs;
  const { onFileSelected, onAnalyze, onChangeImage, onReset } = handlers;

  fileInput.addEventListener("change", async () => {
    const file = fileInput.files?.[0] ?? null;
    await onFileSelected(file);
    fileInput.value = "";
  });

  dropArea.addEventListener("click", () => onChangeImage());

  const fileSelectBtn = dropArea.querySelector("button");
  if (fileSelectBtn) {
    fileSelectBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      onChangeImage();
    });
  }

  dropArea.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      onChangeImage();
    }
  });

  dropArea.addEventListener("dragover", (ev) => {
    ev.preventDefault();
    dropArea.classList.add("dragging");
  });

  dropArea.addEventListener("dragleave", () => {
    dropArea.classList.remove("dragging");
  });

  dropArea.addEventListener("drop", async (ev) => {
    ev.preventDefault();
    dropArea.classList.remove("dragging");
    const file = ev.dataTransfer?.files?.[0] ?? null;
    await onFileSelected(file);
  });

  analyzeBtn.addEventListener("click", () => onAnalyze());
  changeBtn.addEventListener("click", () => onChangeImage());
  resetBtn.addEventListener("click", () => onReset());
}
