# 0079 — Next dev indicator off; SSR/client render must not branch on window

Status: accepted (PO session, mobile audit F)

## Context

Mobile audit screenshots (360px and 390px) showed the Next.js development
indicator — the black pill with the N logo and a red "1 Issue" badge at the
bottom-left corner — sitting on top of the collapsed dock's Undo/Redo
buttons. Measured overlap (Playwright, dev server): at 390×844 the badge
text box (x 58, y 790, 69×32) overlaps Undo by 44×27px; at 360×740 it
overlaps Undo by 45×27px and Redo by 5×27px. The pill is not app UI: it is
Next's dev-only overlay, and it appeared because the page had one live
diagnostic — a React hydration mismatch (recoverable error).

No corner placement works on narrow screens: bottom-left covers the dock's
Undo/Redo, bottom-right covers Fit/Show toolbar, and the top corners cover
header buttons. Moving the pill therefore cannot satisfy "covers no button".

## Decision

1. `devIndicators: false` in `next.config.ts`. Per the Next 16 docs this
   hides the idle indicator; compile/runtime diagnostics still surface in
   the terminal, browser console and DevTools. Production/static builds
   never showed the indicator.
2. Remove the hydration mismatch at its roots instead of hiding its badge
   (with `devIndicators: false` alone the badge still appears whenever a
   diagnostic exists — measured). The studio's first client render must
   match SSR; window-derived values are deferred to mount effects or read
   through `useSyncExternalStore` with the server snapshot, the pattern
   already used for stored library/UI state:
   - header cloud status (`cloudHeaderSupported` via
     `readCloudHeaderSupported`, server snapshot `false`) instead of
     branching on `window.location.hostname` during render;
   - `vw`, `narrow`, `narrow480`, `vvHeight`/`vvBottom` start from their
     server defaults and sync in their existing mount/resize effects;
   - `maxLevel` starts at the server default 3 and syncs to the
     ≤480px cap (2) on mount.

## Consequences

- Dev audits at 360×740 and 390×844: no indicator pill, zero overlap with
  Undo/Redo/Fit/Show toolbar, no console errors, no hydration mismatch.
- One-frame difference: on narrow first load the view briefly renders at
  the desktop defaults before the mount effect applies the narrow values;
  this replaces a full client re-render of the tree after a hydration
  failure, so it is strictly less disruptive.
- Future first-render branches on `window`/`matchMedia` will reintroduce
  the badge (now without the idle pill); keep initial state at the server
  snapshot and sync in effects.

Evidence: screenshots and bounding-box measurements from the PO audit
session (`F-po-issuepill/before-*`, `F-po-issuepill/after-*`).
