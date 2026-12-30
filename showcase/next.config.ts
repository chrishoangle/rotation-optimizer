import path from "node:path";
import type { NextConfig } from "next";

// GitHub Pages serves the site under /rotation-optimizer. Local dev has no prefix.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
  // The planner, scorer, and explanations are imported from ../web/src, so
  // there is one TypeScript copy of the algorithm in the repo.
  turbopack: {
    root: path.join(__dirname, ".."),
    // Without this rule the build succeeds with no styles at all.
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
  // A fixed id keeps the exported file names the same between builds.
  generateBuildId: () => "showcase",
};

export default nextConfig;
