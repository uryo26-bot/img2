const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp"];
const allowedExtensions = [".jpg", ".jpeg", ".png", ".webp"];

export function validateImageFile(file) {
  if (!file) {
    return { ok: false, error: "画像ファイルを選択してください" };
  }

  const sizeOk = file.size <= MAX_SIZE_BYTES;
  if (!sizeOk) {
    return { ok: false, error: "ファイルサイズは10MB以下にしてください" };
  }

  const mimeOk = allowedMimeTypes.includes(file.type);
  const ext = (file.name || "").toLowerCase().includes(".")
    ? `.${(file.name || "").toLowerCase().split(".").pop()}`
    : "";
  const extOk = allowedExtensions.includes(ext);

  if (!mimeOk && !extOk) {
    return { ok: false, error: "画像ファイルを選択してください" };
  }

  return { ok: true };
}
