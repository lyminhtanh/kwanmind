# Clean mode final verification 4 — floatbar "Chi tiết" entry (2026-12-15)

Scope: narrow final check after PR #584 (`8423473`, floatbar "Chi tiết" button),
carrying forward the passes in `cleanmode-verify-2026-12-15` and
`clean-floatdetail-2026-12-15`. Live site: https://kwanmind.pages.dev

Deploy confirmation: `gh run list --branch main` — `cloudflare-pages` run
49618491421 for head `8423473932489ec75a28fcb83676b607177abef0` ("Merge pull
request #584") completed `success` (polled ≤90s). Measurements: `probe.json`,
`search.json` in this folder.

## Method
Fresh Playwright contexts per form factor, returning-user seed applied then
reloaded (fresh context, no state leakage between mobile/desktop/search runs).

## Mobile (Pixel 7 emulation, 412×839)
- `matchMedia("(pointer: coarse)") === true` asserted in-page (probe `coarse: true`).
- Tap node → floatbar visible, single tap only selects: `.km-editmodal` absent,
  closed rail parked off-viewport (y=877 > vh=839). Locked behaviour intact.
  ![mobile floatbar](01-mobile-floatbar.png)
- Labelled "Chi tiết" button (`.km-float-detail`, aria-label "Mở Ngăn chi tiết",
  visible text "Chi tiết") sits in the floatbar primary row — NOT inside the ⋯
  popmenu (`insidePopwrap: false`, `inFloatbar: true`). Size 48×48px (≥44).
  Pairwise bounding-box overlap scan of all visible floatbar buttons: none.
- Tap "Chi tiết" → the visible `.km-rail` sheet is in-viewport
  (x=0, y=352, w=412, h=487; right/bottom within 412×839).
  ![mobile rail open](02-mobile-rail-open.png)

## Desktop (1440×900)
- Click node → same floatbar "Chi tiết" button visible (57.9×48px, ≥44),
  no pairwise overlaps.
  ![desktop floatbar](03-desktop-floatbar.png)
- Click it → `.km-rail` in-viewport (x=1140, y=72, w=300, h=828 within 1440×900).
  ![desktop rail open](04-desktop-rail-open.png)
- Header toggle ("Ngăn chi tiết", `.km-clean-themebtn`) still works: clicking it
  closes the rail (rect collapses to 0×0, not visible).
- Search spot-check: Ctrl+F → fill "the" → "3 chỗ khớp trong 3 Chủ đề"; Enter
  jumps (selected node id `1`) with the rail at 0×0/not visible — search jump
  opens no sheet (carried from ADR 0146 behaviour, re-confirmed live).
  ![desktop search](05-desktop-search.png)

## Observation (non-blocking)
The mobile floatbar screenshot catches a transient first-run hint chip
("Giữ lâu vào Chủ đề…") over the canvas. It does not overlap any floatbar
button (measured overlap scan empty) and is not part of the detail path.

## Scores
- Detail surface: **10/10** — floatbar "Chi tiết" path passes on both mobile
  (coarse) and desktop: labelled, primary-row, ≥44px, no overlaps, opens the
  visible rail in-viewport; header toggle and no-sheet search jump re-confirmed.
- Overall clean mode: **10/10** — carried passes (touch edit, first-load
  overlays, search, clean topbar from cleanmode-verify; floatbar entry from
  clean-floatdetail) plus this final live confirmation.

**10/10 reached.**

## Blockers
None.
