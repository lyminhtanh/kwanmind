// Public base path, inlined at build time from next.config.ts:
// "" on Cloudflare Pages (served at the domain root) and "/kwanmind" on GitHub
// Pages (served under the repo subpath). Absolute public URLs built
// with basePathUrl() therefore work on both deployments unchanged.
const raw = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const BASE_PATH = raw.endsWith("/") ? raw.slice(0, -1) : raw;

export function basePathUrl(path: string): string {
  return `${BASE_PATH}${path.startsWith("/") ? path : `/${path}`}`;
}
