//画像が正常に読み込まれたかを確認する関数
export async function ensureImageLoaded(imgEl) {
  if (!imgEl) throw new Error("画像要素が存在しません");
  if (imgEl.complete && imgEl.naturalWidth > 0 && imgEl.naturalHeight > 0) return;

  await new Promise((resolve, reject) => {
    const onLoad = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error("画像の読み込みに失敗しました"));
    };
    const cleanup = () => {
      imgEl.removeEventListener("load", onLoad);
      imgEl.removeEventListener("error", onError);
    };

    imgEl.addEventListener("load", onLoad);
    imgEl.addEventListener("error", onError);
  });
}

/**
 * object-fit: contain で表示された画像の実際の描画領域を計算する。
 */
export function getContainedImageMetrics(containerEl, imgEl) {
  const containerRect = containerEl.getBoundingClientRect();
  const naturalW = imgEl.naturalWidth || imgEl.width;
  const naturalH = imgEl.naturalHeight || imgEl.height;

  const containerW = containerRect.width;
  const containerH = containerRect.height;

  if (!naturalW || !naturalH || !containerW || !containerH) {
    return {
      containerW,
      containerH,
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      displayW: containerW,
      displayH: containerH,
    };
  }

  const scale = Math.min(containerW / naturalW, containerH / naturalH);
  const displayW = naturalW * scale;
  const displayH = naturalH * scale;
  const offsetX = (containerW - displayW) / 2;
  const offsetY = (containerH - displayH) / 2;

  return { containerW, containerH, scale, offsetX, offsetY, displayW, displayH };
}

/**
 * レイアウト確定後にコールバックを実行する。
 */
export function afterLayout(callback) {
  requestAnimationFrame(() => {
    requestAnimationFrame(callback);
  });
}
