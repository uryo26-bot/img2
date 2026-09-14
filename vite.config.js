import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const apiKey = env.GOOGLE_CLOUD_VISION_API_KEY;

  // 画像認識API(Cloud Vision API)のエンドポイントにリクエストを送信するためのプロキシ設定
  const visionProxy = {
    "/api/vision": {
      target: "https://vision.googleapis.com",
      changeOrigin: true,
      rewrite: (path) => {
        const newPath = path.replace(/^\/api\/vision/, "");
        if (!apiKey) return newPath;
        const separator = newPath.includes("?") ? "&" : "?";
        return `${newPath}${separator}key=${encodeURIComponent(apiKey.trim())}`;
      },
    },
  };

  return {
    server: {
      host: true,
      port: 5173,
      strictPort: true,
      proxy: visionProxy,
    },
    preview: {
      host: true,
      proxy: visionProxy,
    },
  };
});
