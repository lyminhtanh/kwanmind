import type { NextConfig } from "next";

// GitHub Pages gets a static export under /kwanmind (see .github/workflows/pages.yml);
// every other build (Vercel production/preview, local dev) keeps the current
// standalone/root behaviour. The Pages workflow sets GITHUB_PAGES=true.
const isGithubPages = process.env.GITHUB_PAGES === "true";
const basePath = isGithubPages ? "/kwanmind" : "";

const nextConfig: NextConfig = {
  output: isGithubPages ? "export" : "standalone",
  // Cache Components and partial prefetching are unsupported with static
  // exports (node_modules/next/dist/docs/app/guides/static-exports.md).
  cacheComponents: !isGithubPages,
  partialPrefetching: !isGithubPages,
  basePath: basePath || undefined,
  images: { unoptimized: isGithubPages },
  // ADR 0079: hide the Next dev indicator — at its default bottom-left corner
  // the "N Issue" pill covers the Undo/Redo buttons of the collapsed mobile
  // dock (measured overlap at 360px and 390px). Dev diagnostics still surface
  // in the terminal and browser console; production builds never show it.
  devIndicators: false,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
