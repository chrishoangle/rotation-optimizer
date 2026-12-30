// Bundles the solver worker and copies the HiGHS WebAssembly file into public/.
// The worker is built with esbuild, the way ../web builds its app, because
// HiGHS refers to Node modules that only load under Node.
import { build } from "esbuild";
import { copyFileSync, mkdirSync } from "node:fs";

const at = (p) => new URL(p, import.meta.url);
mkdirSync(at("../public/"), { recursive: true });
await build({
  entryPoints: [at("../src/worker/solver.worker.ts").pathname],
  outfile: at("../public/solver.worker.js").pathname,
  bundle: true, format: "esm", target: "es2022", minify: true, platform: "browser",
  external: ["node:*"], logLevel: "warning",
  nodePaths: [at("../node_modules").pathname],
});
copyFileSync(at("../node_modules/highs/build/highs.wasm"), at("../public/highs.wasm"));
console.log("built public/solver.worker.js");
