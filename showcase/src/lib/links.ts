// Kept out of "use client" files: a server page that imports a constant from
// one gets a reference to it, not its value.
export const REPO = "https://github.com/chrishoangle/rotation-optimizer";
// The planner is served beside this site: at /app/ on Pages, and from a local copy everywhere else.
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const PLANNER = BASE ? `${BASE}/app/` : "/app/index.html";
