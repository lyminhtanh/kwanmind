# Clean floatbar detail entry — verification (2026-12-15)

## Change
A labelled "Chi tiết" button (`.km-float-detail`, ☰ icon + `t.floatDetail`
visible text, `aria-label`/`title` = `t.openRail`, `onClick` = `openRail()`)
now sits directly in the selected-topic floatbar, immediately after the
Sửa button (`.km-float-edit`), in all modes/widths where the floatbar
shows. Single-tap = select is unchanged (locked). The button is view-only,
so it is not disabled by `locked`; locked/read-only shared maps already
hide the whole floatbar (`.km-share-readonly .km-floatbar { display:none }`).
New string `floatDetail` added to both dictionaries (VI "Chi tiết" /
EN "Details"); all other floatbar buttons keep `--control-min` sizing
(≥44px clean, ≥48px easy-read via the existing `html.easy-read button` rule).

## Verification (e2e/floatbar-detail.spec.ts, 2 passed)
- Mobile, fresh context, Pixel 7 device, `matchMedia('(pointer: coarse)')`
  asserted true: tap node → floatbar shows "Chi tiết" button (visible text,
  aria-label "Mở Ngăn chi tiết", height ≥44), no floatbar-button bounding
  boxes overlap (asserted pairwise) → tap → `.km-rail` sheet in viewport
  (rect asserted against innerWidth/innerHeight after settle).
  ![mobile floatbar](mobile-floatbar-detail.png)
  ![mobile rail open](mobile-rail-open.png)
- Desktop 1440: same path — select node, "Chi tiết" visible in floatbar,
  no overlaps, click opens rail.
  ![desktop floatbar](desktop-floatbar-detail.png)
  ![desktop rail open](desktop-rail-open.png)

Detail path on mobile is now 2 steps (tap node → Chi tiết) instead of 3
(tap node → ⋯ → Mở Ngăn chi tiết).

## Gates
- lint: 0 errors (139 pre-existing warnings)
- typecheck: pass
- test:unit: 552 pass
- targeted e2e: floatbar-detail.spec.ts 2 passed
- Forbidden-name scan of changed files: 0 hits
