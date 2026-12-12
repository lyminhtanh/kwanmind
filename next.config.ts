import type { NextConfig } from "next";
import pkg from "./package.json" with { type: "json" };

// GitHub Pages gets a static export under /kwanmind (see .github/workflows/pages.yml);
// every other build (Cloudflare Pages production, local dev) keeps the current
// standalone/root behaviour. The Pages workflow sets GITHUB_PAGES=true;
// the Cloudflare Pages job sets STATIC_EXPORT=true (empty base path).
const isGithubPages = process.env.GITHUB_PAGES === "true";
// Cloudflare Pages (pages.dev root, ADR 0100): static export with an EMPTY
// base path. Do not reuse GITHUB_PAGES=true here — that would pin /kwanmind.
const isStaticExportRoot = process.env.STATIC_EXPORT === "true";
const isStaticExport = isGithubPages || isStaticExportRoot;
const basePath = isGithubPages ? "/kwanmind" : "";

const nextConfig: NextConfig = {
  output: isStaticExport ? "export" : "standalone",
  // Cache Components and partial prefetching are unsupported with static
  // exports (node_modules/next/dist/docs/app/guides/static-exports.md).
  cacheComponents: !isStaticExport,
  partialPrefetching: !isStaticExport,
  basePath: basePath || undefined,
  images: { unoptimized: isStaticExport },
  // ADR 0083: hide the Next dev indicator — at its default bottom-left corner
  // the "N Issue" pill covers the Undo/Redo buttons of the collapsed mobile
  // dock (measured overlap at 360px and 390px). Dev diagnostics still surface
  // in the terminal and browser console; production builds never show it.
  devIndicators: false,
  env: { NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_APP_VERSION: pkg.version },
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
