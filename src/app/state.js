import { AppState } from "./constants.js";
import { setButtonDisabled, showEl, showLoading } from "../ui/dom.js";

/**
 * 画面状態に応じて UI を更新する。
 * @param {string} state
 * @param {object} refs
 * @param {object} [options]
 */
export function applyAppState(state, refs, options = {}) {
  const {
    uploadCard,
    previewCard,
    resultsSection,
    errorAlert,
    statusMessage,
    analyzeBtn,
    changeBtn,
    resetBtn,
  } = refs;

  if (state === AppState.IDLE) {
    showEl(previewCard, false);
    showEl(uploadCard, true);
    showEl(resultsSection, false);
    errorAlert.style.display = "none";
    statusMessage.innerHTML = "";
    setButtonDisabled([analyzeBtn, changeBtn, resetBtn], true);
    return;
  }

  if (state === AppState.IMAGE_SELECTED) {
    errorAlert.style.display = "none";
    statusMessage.innerHTML = "";
    showEl(uploadCard, false);
    showEl(previewCard, true);
    showEl(resultsSection, false);
    setButtonDisabled([analyzeBtn, changeBtn, resetBtn], false);
    return;
  }

  if (state === AppState.MODEL_LOADING) {
    showEl(uploadCard, false);
    showEl(previewCard, true);
    showEl(resultsSection, false);
    showLoading(statusMessage, "Google Cloud Vision API を準備しています…");
    setButtonDisabled([analyzeBtn, changeBtn, resetBtn], true);
    return;
  }

  if (state === AppState.ANALYZING) {
    showEl(uploadCard, false);
    showEl(previewCard, true);
    showEl(resultsSection, false);
    showLoading(statusMessage, "画像を分析しています…");
    setButtonDisabled([analyzeBtn, changeBtn, resetBtn], true);
    return;
  }

  if (state === AppState.DONE) {
    showEl(uploadCard, false);
    showEl(previewCard, true);
    showEl(resultsSection, Boolean(options.showResults));
    if (typeof options.text === "string" && options.text.length > 0) {
      statusMessage.textContent = options.text;
    } else {
      statusMessage.innerHTML = "";
    }
    errorAlert.style.display = "none";
    setButtonDisabled([analyzeBtn, changeBtn, resetBtn], false);
    return;
  }

  if (state === AppState.ERROR) {
    const keepPreview = Boolean(options.keepPreview);
    showEl(uploadCard, !keepPreview);
    showEl(previewCard, keepPreview);
    showEl(resultsSection, false);
    statusMessage.innerHTML = "";
    setButtonDisabled([analyzeBtn], !keepPreview);
    setButtonDisabled([changeBtn, resetBtn], false);
    if (options.text) {
      errorAlert.textContent = options.text;
      errorAlert.style.display = "";
    }
  }
}
