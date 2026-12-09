# Share-link and node-image load as lazy chunks, gated by a bundle budget

Status: accepted (2026-12-09, PO perf audit)

`mindmap-studio.tsx` no longer statically imports `@/lib/share-link` or `@/lib/node-image`. Both load via dynamic `import()` at the point of use: opening a `#map=` link, creating a share link, attaching/removing a node image, loading images for a map that actually carries image refs, and PNG/PDF export. The one pure render-time check (`mediaOverBudget`) is computed inline from node byte counts (50 MiB ceiling, mirroring `node-image.ts`) so rendering stays synchronous. Behaviour is unchanged; the audit found both modules small but statically bundled, violating the ADR 0027 lazy-package pattern already proven by the Pomodoro feature and `export-pdf`.

A dependency-free gate enforces the audit budget: `scripts/check-bundle-budget.mjs` (`npm run bundle:check`, run in CI after the Playwright build) sums the gzip size of the entry page's JS from `.next/build-manifest.json` and fails above 250 KB initial gzip. Lazy chunks are excluded by construction (they are not entry files). Raising the budget requires an ADR update with before/after measurements, per the audit rule "no measurement, no merge".

Consequences: the media-store and share codecs sit in separate chunks the service worker may cache on demand; first use of each pays one chunk fetch. New one-shot actions (export, resize, decode) must follow the same dynamic-import pattern; static imports into `mindmap-studio.tsx` are reserved for the measured core (mindmap/studio/theme).
