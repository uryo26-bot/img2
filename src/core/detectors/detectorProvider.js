import { CloudVisionDetector } from "./cloudVisionDetector.js";

let detectorInstance = null;
let detectorPromise = null;

/** 画像認識エンジンの差し替えポイント（現在: Google Cloud Vision） */
export async function getDetector() {
  if (detectorInstance) return detectorInstance;
  if (!detectorPromise) {
    detectorInstance = new CloudVisionDetector();
    detectorPromise = detectorInstance.load();
  }
  await detectorPromise;
  return detectorInstance;
}
