# 0034 — Quét chọn bằng chuột trên vùng trống (lasso desktop)

## Decision

- **Quét chọn (lasso) v1 is mouse-only:** a left-button press on empty
  canvas (never starting on a node, so node drags are untouched) drags a
  frame; past a 6px threshold it becomes a lasso, releasing selects every
  visible node the frame touches (partial overlap counts). Below the
  threshold it stays the existing empty-canvas click. **Esc** mid-drag
  cancels the frame and keeps the previous selection. Holding
  **Shift/Ctrl/⌘ at drag start adds** to the current multi-selection
  (union, preorder, deduped); a plain drag replaces it. An empty frame
  (no modifier) leaves the selection unchanged. `sel` becomes the first
  hit in preorder so the detail pane keeps one anchor. The pure rule is
  `applyLassoSelect` in `src/lib/studio.ts`, tested at that seam.
- **Touch lasso is parked, deliberately:** one-finger drag on empty canvas
  is pan — a settled PO-C behaviour we do not break — and two fingers are
  pinch (which cancels an in-progress lasso frame, like it cancels a node
  drag). On touch, multi-select goes through the existing ⋯ "Chọn nhiều"
  (+ toggle) path. Help says exactly this; no silent "later".
- **Collective actions in v1 are only the ones already defined over
  `multi`:** (a) Delete (`deleteSelectedSession`, root excluded),
  (b) drag the cluster (move / re-parent via existing `applyDrop`),
  (c) exit multi-select back to one node. Everything else — collective
  checkbox/icon/collapse, add-child/sibling for many, cross-link from a
  cluster — is parked: each needs its own PO decision, not a quiet rider
  on lasso.
- **One `commitMap` = one undo step** for every collective action; lasso
  itself only changes `multi`/`sel` and is not an undo step.
- **Lock (ADR 0025) allows lasso** — selecting is reading — while every
  collective edit stays gated by the lock exactly as today. Lasso never
  commits. Presentation mode has no lasso (same early-return as other
  handlers); while editing text, the editor never starts a frame. Focus
  mode allows mouse lasso (selection does not edit).

## Consequences

No parallel selection store: the frame writes `multi`/`sel` only. Double-
click on empty space still adds a child (the drag end suppresses the
synthetic click the way pan/pinch already do). The frame carries
`role="status"` + `aria-label` "Quét chọn Chủ đề" / "Lasso-select topics"
via `strings.ts`, VI/EN in step; no new global shortcut (Ctrl/⌘ is taken
by toggle/palette).
