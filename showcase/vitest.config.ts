import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@solver": path.resolve(__dirname, "../web/src"), "@": path.resolve(__dirname, "src") } },
  test: { include: ["test/**/*.test.ts"], testTimeout: 30000 },
});
