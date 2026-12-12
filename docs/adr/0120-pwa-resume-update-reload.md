# 0120 — Installed PWA picks up a new build on resume, without losing edits

Status: accepted. Portable core rule: a new service worker activates and
the page reloads into it, but never over unsaved work.

## Context

`public/sw.js` already served fresh HTML on every real navigation
(`cache: "no-store"`), cached hashed static assets cache-first, evicted
stale assets on shell refresh, and called `skipWaiting` + `clients.claim`
on install/activate. Yet an installed PWA resumed from recents/home
screen ran the old in-memory JS indefinitely: resume is not a navigation,
nothing called `registration.update()`, nothing sent `KWANMIND_REFRESH`
to the SW, and nothing reloaded the page when a new SW took control.

## Decision

- After registering the SW (production only), the page calls
  `registration.update()` when it becomes visible and on window focus,
  throttled to at most once per minute, and sends `KWANMIND_REFRESH`
  (online only) so the SW refreshes the cached shell in the background.
- On `updatefound`, when the new worker is `installed` and an old
  controller still serves the page, the page posts `SKIP_WAITING`; the SW
  handles it with `self.skipWaiting()` (the install path already
  skip-waits, this covers a worker that reached `waiting` another way).
- On the first `controllerchange`, the page reloads once to fetch the new
  HTML and chunks — but only when safe: no node is being edited
  (`session.editing === null`) and the localStorage persist has finished
  (`headerSaveState === "saved"`, the header save indicator). If unsafe,
  the reload is deferred and fires as soon as both become safe.
- Loop guard: a per-page-load ref plus a sessionStorage timestamp
  (60 s window) prevent reload loops after the reload itself, without
  blocking a later deploy in the same tab session.

The decision logic is the pure helper `src/lib/pwa-update.ts`
(`shouldReloadOnUpdate`, `shouldCheckForUpdate`, `shouldSendRefresh`),
unit-tested with simulated editing/save states.

## Unchanged

Navigation `no-store`, hashed-static CacheFirst, stale-asset eviction in
`refreshShell`, offline fallback, and cloud-dirty state (a map differing
from its Drive record is localStorage-persisted and survives reload, so
it does not block the update reload).
