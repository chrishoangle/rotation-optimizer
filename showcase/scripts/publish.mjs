// Copies the static export into ../docs, which GitHub Pages serves.
// Only files this script wrote before are removed, so docs/app (the planner),
// docs/algorithm.md, and docs/site-data.json are never touched.
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";

const at = (p) => new URL(p, import.meta.url);
const out = at("../out/"), docs = at("../../docs/"), list = at("../../docs/.showcase-files.json");
const keep = new Set(["app", "algorithm.md", "site-data.json", ".nojekyll", ".showcase-files.json"]);
const names = readdirSync(out);
const clash = names.filter((n) => keep.has(n));
if (clash.length) throw new Error(`the export would overwrite ${clash.join(", ")}`);
const before = existsSync(list) ? JSON.parse(readFileSync(list, "utf8")) : [];
for (const n of before) if (!keep.has(n) && !n.includes("/") && !n.includes("..")) rmSync(new URL(n, docs), { recursive: true, force: true });
for (const n of names) cpSync(new URL(n, out), new URL(n, docs), { recursive: true });
writeFileSync(list, JSON.stringify(names.sort(), null, 2) + "\n");
console.log(`copied ${names.length} entries to docs/`);
