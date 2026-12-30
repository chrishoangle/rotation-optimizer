// Copies the built planner into public/app, so "Open the dinner planner" opens
// this checkout's planner in local runs. The Pages build has it at docs/app already.
import { cpSync, rmSync } from "node:fs";

const to = new URL("../public/app/", import.meta.url);
rmSync(to, { recursive: true, force: true });
if (!process.env.NEXT_PUBLIC_BASE_PATH) cpSync(new URL("../../docs/app/", import.meta.url), to, { recursive: true });
