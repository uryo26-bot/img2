import { getDetector } from "../core/detectors/detectorProvider.js";
import { createPipelineData } from "../core/pipeline/createPipelineData.js";
import { ensureImageLoaded, afterLayout } from "../lib/image/imageUtils.js";
import { validateImageFile } from "../lib/upload/fileValidation.js";
import { renderResults } from "../ui/renderResults.js";
import { AppState } from "./constants.js";
import { applyAppState } from "./state.js";

/**
 * アプリの操作ロジック（画像選択・分析・リセット）を管理する。
 * @param {object} refs
 */
export function createAppController(refs) {
  let objectUrl = null;
  let lastDetections = [];
  // 現在選択中の検出枠。objects[].selectionId を保持する（種類 ID ではない）
  let selectedSelectionId = null;
  let resizeListener = null;

  const setState = (state, options = {}) => applyAppState(state, refs, options);

  function cleanupObjectUrl() {
    if (objectUrl) {
      try {
        URL.revokeObjectURL(objectUrl);
      } catch {
        // ignore
      }
    }
    objectUrl = null;
  }

  function clearOverlay() {
    const ctx = refs.bboxCanvas.getContext("2d");
    if (!ctx) return;
    const rect = refs.bboxCanvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);
  }

  function redrawResults() {
    if (!refs.previewImg.src || lastDetections.length === 0) return;
    renderResults({
      canvas: refs.bboxCanvas,
      containerEl: refs.previewInner,
      imgEl: refs.previewImg,
      listEl: refs.resultsList,
      objects: lastDetections,
      selectedSelectionId,
      onSelect: handleObjectSelect,
    });
  }

  function handleObjectSelect(selectionId) {
    selectedSelectionId = selectionId;
    redrawResults();
  }

  function attachResizeRedraw() {
    if (resizeListener) window.removeEventListener("resize", resizeListener);
    resizeListener = () => redrawResults();
    window.addEventListener("resize", resizeListener, { passive: true });
  }

  function detachResizeRedraw() {
    if (resizeListener) window.removeEventListener("resize", resizeListener);
    resizeListener = null;
  }



  //画像ファイルを選択するための関数
  async function handleSelectedFile(file) {
    const { ok, error } = validateImageFile(file); // 正常に動作してくれる画像ファイルかをチェックする
    if (!ok) {
      setState(AppState.ERROR, { text: error });
      return;
    }

    if (!file) return;
    cleanupObjectUrl(); 

    refs.errorAlert.style.display = "none";
    refs.errorAlert.textContent = "";
    
    objectUrl = URL.createObjectURL(file); // ブラウザ内の一時URLを作る(サーバーには送信しない)
    refs.previewImg.alt = file.name || "アップロード画像";
    refs.previewImg.src = objectUrl;

    refs.resultsSection.style.display = "none";
    refs.resultsList.innerHTML = "";
    lastDetections = [];
    selectedSelectionId = null;
    clearOverlay();

    try {
      await ensureImageLoaded(refs.previewImg); // 画像が正常に読み込まれたかを確認する関数のチェック完了を待つ
      refs.previewAspect.innerHTML = ""; // プレビューのアスペクト比を設定する
      refs.previewInner.style.aspectRatio = `${refs.previewImg.naturalWidth} / ${refs.previewImg.naturalHeight}`;
    } catch (e) {
      console.error(e);
      setState(AppState.ERROR, { text: "画像の読み込みに失敗しました。別の画像を試してください。" });
      return;
    }

    setState(AppState.IMAGE_SELECTED); // 状態をIMAGE_SELECTEDにし,分析を開始するボタンを有効化
  }

  async function analyzeImage() {
    if (!refs.previewImg.src) return;

    setState(AppState.MODEL_LOADING);
    let modelLoaded = false;

    try {
      await ensureImageLoaded(refs.previewImg);
      const detector = await getDetector();
      modelLoaded = true;
      setState(AppState.ANALYZING);

      const objects = await detector.detect(refs.previewImg);
      lastDetections = objects;

      // 将来の Source / News 連携用（現時点では objects のみ利用）
      createPipelineData(objects);

      if (!objects || objects.length === 0) {
        refs.resultsList.innerHTML = "";
        clearOverlay();
        setState(AppState.DONE, {
          showResults: false,
          text: "物体を認識できませんでした。別の画像を試してください。",
        });
        return;
      }

      selectedSelectionId = null;

      afterLayout(() => {
        renderResults({
          canvas: refs.bboxCanvas,
          containerEl: refs.previewInner,
          imgEl: refs.previewImg,
          listEl: refs.resultsList,
          objects,
          selectedSelectionId,
          onSelect: handleObjectSelect,
        });
        attachResizeRedraw();
        setState(AppState.DONE, {
          showResults: true,
          text: "分析が完了しました。",
        });
      });
    } catch (e) {
      console.error(e);
      setState(AppState.ERROR, {
        text: modelLoaded
          ? "分析に失敗しました。別の画像を試してください。"
          : "Google Cloud Vision API に接続できませんでした。.env の API キーを確認してください。",
        keepPreview: true,
      });
    }
  }

  function resetAll() {
    cleanupObjectUrl();
    refs.previewImg.src = "";
    refs.previewImg.alt = "";
    refs.previewInner.style.aspectRatio = "4 / 3";
    refs.resultsList.innerHTML = "";
    lastDetections = [];
    selectedSelectionId = null;
    clearOverlay();
    detachResizeRedraw();
    refs.errorAlert.style.display = "none";
    refs.statusMessage.innerHTML = "";
    setState(AppState.IDLE);
  }

  function triggerFilePick() {
    refs.fileInput.click();
  }

  return {
    handleSelectedFile,
    analyzeImage,
    resetAll,
    triggerFilePick,
    setState,
  };
}
