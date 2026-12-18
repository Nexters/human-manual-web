import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import { missions, archived } from "./src/components/result/chemiGacha/missions.ts";

export default defineConfig({
  plugins: [
    react(),
    {
      // 독립 배포되는 OG 함수에서도 앱과 같은 질문을 사용한다.
      name: "mission-og-questions",
      apply: "build",
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "og/missions.json",
          source: JSON.stringify(
            Object.fromEntries(
              [...missions, ...archived].map(({ id, question }) => [
                id,
                id === "11" ? "우리 둘이 가게를 차린다면?" : question,
              ]),
            ),
          ),
        });
      },
    },
    tailwindcss(),
    {
      name: "exclude-local-analytics",
      apply: "serve",
      transformIndexHtml: {
        order: "pre",
        handler(html) {
          return html.replace(
            /<!-- production-analytics:start -->[\s\S]*?<!-- production-analytics:end -->/,
            "",
          );
        },
      },
    },
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    proxy: {
      // 상대경로 API 요청도 로컬 백엔드로 전달한다.
      "/api": {
        target: "http://localhost:8001",
      },
    },
  },
});
