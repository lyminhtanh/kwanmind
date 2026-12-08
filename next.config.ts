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
