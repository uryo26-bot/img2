import { createAppController } from "./controller.js";
import { AppState } from "./constants.js";
import { bindLayoutEvents, createAppLayout } from "../ui/layout.js";

export function mountApp(rootEl) {
  if (!rootEl) throw new Error("Root element not found");

  //ヘッダー、アップロード枠、プレビュー、Canvas、ボタンなどを document.createElement で作り、後から操作したい要素だけを refs というオブジェクトにまとめて返す（refs = references、部品の住所録）
  const refs = createAppLayout(rootEl);
  //アプリの操作ロジック（画像選択・分析・リセット）を作る
  const controller = createAppController(refs);

  //ボタンのクリックやドラッグ＆ドロップを、コントローラーの関数につなぐ
  bindLayoutEvents(refs, {
    onFileSelected: (file) => controller.handleSelectedFile(file),
    onAnalyze: () => controller.analyzeImage(),
    onChangeImage: () => controller.triggerFilePick(),
    onReset: () => controller.resetAll(),
  });

  //初期状態を IDLE にする
  controller.setState(AppState.IDLE);
}

//最後に状態を IDLE（初期状態）にして待機する。ui/ は「何が起きたか」を通知するだけで、「どうするか」は app/ が決めるという分担です。