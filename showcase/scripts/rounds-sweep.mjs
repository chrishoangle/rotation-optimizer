// Times the browser's solver on the example dinner with more rounds, the way
// ../benchmarks/rounds_sweep.py times the Python one. Run: node scripts/rounds-sweep.mjs
import { build } from "esbuild";
import { mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { cpus, tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "rounds-sweep-"));
try {
  const outfile = join(dir, "sweep.mjs");
  await build({
    stdin: { contents: 'export { solveForm } from "./src/lib/event"; export { exampleForm } from "./src/lib/example"; export { provenOptimal } from "@solver/planning";', resolveDir: root },
    bundle: true, platform: "node", format: "esm", outfile, alias: { "@solver": join(root, "../web/src") }, logLevel: "error",
  });
  const { solveForm, exampleForm, provenOptimal } = await import(pathToFileURL(outfile).href);
  const highs = await createRequire(join(root, "package.json"))("highs")();
  console.log(`H = 10, G = 10, 10 s limit, Node ${process.version}, HiGHS 1.15.3, ${cpus()[0].model}`);
  for (const rounds of [1, 2, 3, 4, 5, 10]) {
    const runs = [1, 2, 3].map(() => solveForm(highs, { ...exampleForm, rounds }));
    const times = runs.map((p) => p.runtimeS).sort((a, b) => a - b);
    console.log(`R = ${rounds}  score ${runs[0].totalScore}  proven ${runs.every(provenOptimal)}  median ${times[1].toFixed(3)} s`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
