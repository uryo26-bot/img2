/**
 * HTMLImageElement を Base64 文字列（data URL の payload 部分）に変換する
 * 画像のサイズを取得し、canvas に描画してから data URL に変換する
 */
export async function imageElementToBase64(imageElement) {
  const width = imageElement.naturalWidth || imageElement.width;
  const height = imageElement.naturalHeight || imageElement.height;

  if (!width || !height) {
    throw new Error("画像サイズを取得できませんでした");
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("画像の変換に失敗しました");
  }

  ctx.drawImage(imageElement, 0, 0, width, height);

  const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
  const commaIndex = dataUrl.indexOf(",");
  if (commaIndex === -1) {
    throw new Error("画像の変換に失敗しました");
  }

  return dataUrl.slice(commaIndex + 1);
}
