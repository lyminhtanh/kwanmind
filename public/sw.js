// Kwanmind offline support.
// The shell is refreshed as one consistent set whenever the app is online:
// pages are fetched first, then every /_next/static file they reference,
// and only then are the pages stored. After a deploy the offline copy
// never mixes HTML with missing JS. (Pattern from pimsleur-webapp public/sw.js.)
const CACHE_NAME = "kwanmind-shell-v1";
// "" at the domain root (Cloudflare Pages), "/kwanmind" under GitHub Pages: this
// file is served from the deployment base, so strip "/sw.js" from its
// own URL to derive the prefix instead of hardcoding either one.
const BASE = self.location.pathname.replace(/\/sw\.js$/, "");
const PAGES = [`${BASE}/`];
const EXTRA = [`${BASE}/offline.html`, `${BASE}/manifest.webmanifest`, `${BASE}/icon.svg`];
let refreshing = null;
// Ids of optional feature packages the person enabled (PO-PM2/ADR 0027),
// sent by the page via KWANMIND_FEATURES; their lazy chunks are exempt from
// the shell-refresh eviction below so they keep working offline. Unknown
// message shapes (older pages) are simply ignored.
let enabledFeatures = new Set();
// Turbopack names lazy chunks by hash, not by the webpackChunkName magic
// comment, so a filename pattern alone would miss them: also exempt a
// cached chunk whose body carries the enabled package's implementation
// marker (a string that exists only inside the package code, never in the
// host registry/strings chunks).
const FEATURE_MARKERS = { pomodoro: "Hết giờ làm" };

async function featureExempt(request, cache, path) {
  for (const id of enabledFeatures) {
    if (!/^[a-z0-9-]+$/.test(id)) continue;
    if (path.includes(`/feature-${id}-`)) return true;
    const marker = FEATURE_MARKERS[id];
    if (marker) {
      try {
        const hit = await cache.match(request);
        if (hit && (await hit.clone().text()).includes(marker)) return true;
      } catch {
        // Unreadable cache entry: fall through to the eviction.
      }
    }
  }
  return false;
}

function assetsIn(html) {
  const found = new Set();
  for (const match of html.matchAll(/["'(]((?:\/[^"'()\s/]+)*\/_next\/static\/[^"'()\s\\]+)/g)) found.add(match[1]);
  return [...found];
}

async function refreshShell() {
  const cache = await caches.open(CACHE_NAME);
  const pages = await Promise.all(PAGES.map(async (path) => {
    const response = await fetch(path, { cache: "no-store", credentials: "same-origin" });
    if (!response.ok) throw new Error(`could not fetch ${path}`);
    return { path, response, html: await response.clone().text() };
  }));
  const needed = new Set(pages.flatMap((page) => assetsIn(page.html)));
  await Promise.all([...needed].map(async (asset) => {
    if (await cache.match(asset)) return;
    const response = await fetch(asset, { credentials: "same-origin" });
    if (response.ok) await cache.put(asset, response);
  }));
  await Promise.all(pages.map((page) => cache.put(page.path, page.response)));
  await Promise.all(EXTRA.map((path) => cache.add(path).catch(() => undefined)));
  for (const request of await cache.keys()) {
    const path = new URL(request.url).pathname;
    if (path.startsWith(`${BASE}/_next/static/`) && !needed.has(path) && !(await featureExempt(request, cache, path))) await cache.delete(request);
  }
}

function refreshInBackground() {
  if (refreshing) return refreshing;
  refreshing = refreshShell().catch(() => undefined).finally(() => {
    refreshing = null;
  });
  return refreshing;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(EXTRA)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request, { cache: "no-store" });
          if (response.ok) refreshInBackground();
          return response;
        } catch {
          const cache = await caches.open(CACHE_NAME);
          return (await cache.match(request.url)) || (await cache.match(`${BASE}/`)) || (await cache.match(`${BASE}/offline.html`));
        }
      })(),
    );
    return;
  }

  if (request.url.includes("/_next/static/")) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const hit = await cache.match(request);
        if (hit) return hit;
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      }),
    );
  }
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
  if (event.data?.type === "KWANMIND_REFRESH") refreshInBackground();
  if (event.data?.type === "KWANMIND_FEATURES" && Array.isArray(event.data.ids)) {
    enabledFeatures = new Set(event.data.ids.filter((id) => typeof id === "string"));
  }
});
