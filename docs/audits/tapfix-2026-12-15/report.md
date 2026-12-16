# tapfix 2026-12-16 — touch tap bugs

## 1. Double-tap intermittent (modal flashes then closes)
Root cause: touch double-tap deferred `beginEditTopic` by 80ms; the tap's
synthesized click/blur then landed on the fresh editor and `NodeEditField`
onBlur finished it. Fix: open synchronously on second-tap pointerdown,
`suppressUntilRef` +800ms, and a <500ms mount-blur guard in NodeEditField
(refocus instead of finish). `onDoubleClick` early-returns when already
editing. Proof: e2e coarse Pixel 7, 5 consecutive runs — modal visible and
still open after 1s + synthesized click.
![double-tap modal stays](01-doubletap-modal-stays.png)

## 2. Node swelling at overview zoom
Root cause: overview tap called `setFocusedBranchId` (ADR 0071
jump-to-branch), recentring/zooming the canvas. Fix (ADR 0148): overview
tap is pick/select only, falls through to normal pick; no zoom change, no
branch-focus entry. Branch focus stays via floatbar button/search.
Proof: canvas width before/after tap identical (`384.781px` → `384.781px`),
no `.branch-out` dimming.
![overview tap no zoom](02-overview-tap-nozoom.png)

## 3. Floatbar overlaps bottom dock
Fix: dock-lift measured on the rendered floatbar rect — lift the bar so
its bottom clears the dock top (target 10px margin; measured gap 7.4px at
the sub-pixel dock edge 744.44, fbBottom 737), re-measured on dock resize
and after measured-size placement settles.
![floatbar above dock](03-floatbar-above-dock.png)

Unchanged: single-tap select+floatbar, long-press 500ms context menu,
Sửa primary, pinch zoom. ADR 0148 added (amends ADR 0071 slice, ADR 0146
timing). E2E: `e2e/tapfix.spec.ts` (3 tests).
