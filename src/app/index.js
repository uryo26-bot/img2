import { createAppController } from "./controller.js";
import { AppState } from "./constants.js";
import { bindLayoutEvents, createAppLayout } from "../ui/layout.js";

export function mountApp(rootEl) {
  if (!rootEl) throw new Error("Root element not found");

  const refs = createAppLayout(rootEl);
  const controller = createAppController(refs);

  bindLayoutEvents(refs, {
    onFileSelected: (file) => controller.handleSelectedFile(file),
    onAnalyze: () => controller.analyzeImage(),
    onChangeImage: () => controller.triggerFilePick(),
    onReset: () => controller.resetAll(),
  });

  controller.setState(AppState.IDLE);
}
