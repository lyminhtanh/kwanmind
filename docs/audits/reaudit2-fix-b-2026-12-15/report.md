# Reaudit2-B — Mobile clean-mode fixes (2026-12-15)

Method: production build (`next start`, 127.0.0.1:3161), Pixel 7 descriptor
with viewport overridden to 390×844 / 360×844, fresh context per width,
`matchMedia('(pointer: coarse)').matches === true` asserted in-page at both
widths. Before/after rects in `measurements-before.json` /
`measurements-after.json`.

## Verdicts

### 1. Dock two rows — REAL, fixed

Before (390): rows at y=715 and y=774; Undo x=−11 (overflow) once nowrap was
tried. Root cause beyond CSS wrap: `chromeFull` passed laggy
`narrow480`/`wide900` state (initialised to desktop values, synced by
effects) which overrode the correct live `window.innerWidth` in the chrome
plan — at 360px the plan still thought "desktop", rendering the wide zoom
segment and omitting the Assistant dock button entirely. Fix: plan derives
`narrow480`/`wide900` from `viewportWidth` (already passed correctly).
Result: exactly one row — Undo/Redo/zoom-segment/Fit/Assistant/Hide, all targets ≥48px,
in-viewport at 360 and 390 (tightened gaps + icon-only Assistant/Hide ≤480; ADR 0138 zoom seg kept).

![390 clean dock after](390-02-clean.png)

![360 clean dock after](360-02-clean.png)

### 2. Floatbar overlaps dock — REAL, fixed (by #1)

Before: floatbar bottom 742 vs 2-row dock top 704 → 38px overlap (audit
measured 25px with a single-row floatbar). After: dock top 760, floatbar
bottom 742 → 18px gap at both widths. The floatbar's fixed 88px offset
matches the one-row dock.

![390 floatbar after](390-04-floatbar.png)

### 3. Edit modal top-anchored — REAL, fixed

Before: modal y=48, h=239 (centre 167 vs viewport centre 422), despite a
"centred modal" comment. Fix: scrim `align-items: center`.
After: y=320, h=239, centre 440 ≈ 422; textarea font 21px (≥16px) at fit
and after zoom-in taps; hint chip hidden while editing (0×0 rect).

![390 edit modal after](390-05-edit.png)

### 4. Long-press has no context menu — ARTIFACT

A 750ms CDP touch hold on a node opens the node context menu including
"Mở Ngăn chi tiết", "Xóa", "Sao chép Chủ đề", etc. The audit's tap-based
probe never held long enough. No code change.

![390 long-press menu](390-06-longpress.png)

### 5. Hidden-dock restore CTA — REAL (label hidden), fixed

Before: 48×48 icon-only; the ≤480 rule hid `.km-docklab` text and the
restore pill was not excepted. After: 90×48 pill with visible label
"Hiện thanh công cụ" (text rect 72px wide) at both widths.

![390 hidden dock after](390-03-hidden.png)

### 6. Onboarding covers canvas centre — REAL, fixed

Before: card y=213, h=367, bottom=580 — the viewport centre (422) was
inside the card. After: y=483, h=253 (30dvh cap, scrollable), bottom=736,
above the dock, centre clear.

![390 first load after](390-01-first.png)

## Changed files

- `/home/lmt/workplace/kwanmind-reaudit2-b/src/app/globals.css` — one-row
  clean dock rules, zoom steps/% hidden in clean ≤720, restore label,
  low onboarding/welcome sheets, centred edit scrim, hint-chip hide.
- `/home/lmt/workplace/kwanmind-reaudit2-b/src/components/mindmap-studio.tsx`
  — chrome plan derives narrow480/wide900 from live viewport width.
- `/home/lmt/workplace/kwanmind-reaudit2-b/e2e/cleanfix-b-mobile.spec.ts` —
  one-row assertion, centred-modal assertion, zoom via popover (inline
  zoomstep no longer exists in easy-narrow dock), hydration settle wait.
- `/home/lmt/workplace/kwanmind-reaudit2-b/docs/adr/0153-clean-mobile-one-row-dock-centred-edit.md`
