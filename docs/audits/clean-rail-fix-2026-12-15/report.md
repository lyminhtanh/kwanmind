# Clean rail entry fix — 2026-12-15

Bug (final reaudit C3): Ngăn chi tiết unreachable in clean desktop.

## Fix

Header button `clean-rail-header` beside the clean Chủ đề button in
`src/components/mindmap-studio.tsx` (cleanMode only, not shared maps):
rail icon + visible word label `t.railToggle`, `aria-pressed={railShown}`,
`onClick=toggleRail`, reuses `.km-clean-themebtn` styling (display:none
≤720px, ≥44px (`--control-min`) at ≥721px). Clean ⋯ menu contents unchanged.

## Verdicts

- **Header entry: PASS.** 1440px: button visible, ≥44px, click → `.km-rail`
  visible in viewport, `aria-pressed=true`, rail title wraps 2 lines,
  second click closes. ![Desktop rail open](desktop-rail-open.png)
- **Context-menu root cause: test artifact, not a product bug.** Repro with
  right-click first: item found at rect 491,615 180×37.7, `elementFromPoint`
  = the item itself (coveredBy=null), in viewport; click opens the rail.
  The reaudit's 3 timeouts are consistent with clicking before/without the
  right-click that opens the menu. No product change needed there; the new
  header entry makes the panel reachable regardless.
- **Mobile path: PASS, no change needed.** At 390px coarse the header button
  is hidden (by design, ≥721px); tapping a node opens Ngăn chi tiết directly
  (select + detail on coarse pointers), and the floatbar ⋯ menu carries the
  same `openRail` action. ![Mobile rail open](mobile-rail-open.png)

## Gates

lint 0 errors (139 pre-existing warnings), typecheck clean, test:unit pass,
e2e `clean-rail-entry.spec.ts` 3/3 (desktop toggle+title, ctx-menu repro,
mobile coarse tap).
