import { defineConfig } from "vitest/config";
import { viteSingleFile } from "vite-plugin-singlefile";
export default defineConfig({
  optimizeDeps: { include: ["pdf-lib"] },
  plugins: [viteSingleFile()],
  test: { include: ["tests/*.test.ts"] },
  build: { target: "es2022" },
});
