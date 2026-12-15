# Cleanfix-B — mobile clean dock + touch edit modal (2026-12-15)

Fixes the two Cao blockers from audit B-mobile (`../cleanmode-audit-2026-12-15/B-mobile/report.md` §3/§5/§7):

1. **Bottom dock buttons overlapped** at 390/360 (Undo/Redo vs zoom −/%/+).
   Root cause: the ≤720 clean block set the zoom seg to `flex: 1 1 0; min-width: 0`
   while its buttons kept `min-width: 48px`, so the seg shrank below its content
   and the buttons spilled over their neighbours. Fix: seg and buttons are now
   `flex: none` (shrink 0) with the 48px token minimum; the dock wraps whole
   48px targets to a second row instead of squeezing any of them
   (`src/app/globals.css`).
2. **Touch topic edit clipped/overflowed** and the Welcome card covered the
   editor buttons. On coarse (touch) pointers, editing a topic now opens a
   centred modal dialog (portal outside the zoom/pan canvas): dimmed scrim,
   one underlined input at 21px (≥16px floor), prominent **Xong**/**Hủy**,
   plus Thêm Chủ đề con / Thêm Chủ đề cùng cấp when applicable. The modal
   height follows the visual viewport (`--km-vvh`), so it stays above the
   virtual keyboard. Starting an edit closes the Welcome card. Fine pointers
   keep the existing inline editor; double-tap remains a shortcut and the
   labelled Sửa button stays the primary touch path.

Zoom proof (fresh mobile contexts, seed-free except where noted): the modal
rect is identical at fit zoom, ~100% (7 × zoom-in taps) and the 200% manual
cap (14 taps) — x=12, w=336 at 360px; x=27, w=336 at 390px; input 304px wide,
font 21px. Typing a new title and tapping Xong commits at max zoom at both
widths. Welcome: present before edit (count 1), gone during edit (count 0).

![Dock 360 — no overlapping buttons, all ≥48px](360-01-dock.png)

![Dock 390](390-01-dock.png)

![Toolbar hidden 390 — single reopen button](390-02-toolbar-hidden.png)

![Edit modal at fit zoom, 360](360-03-modal-fit.png)

![Edit modal at ~100% zoom, 360](360-04-modal-zoom100.png)

![Edit modal at 200% cap, 360 — same rect, dimmed canvas behind](360-05-modal-zoom200cap.png)

![After committing the edit at max zoom, 390](390-06-after-commit.png)

![Welcome closed automatically when editing starts, 390](390-07-welcome-closed-on-edit.png)

Bounding-box proof: overlap pairs = 0 at both widths; every dock button
≥48×48 and inside the viewport (see e2e `cleanfix-b-mobile.spec.ts`).

MCP servers unavailable in this session (data only): @kirocrew-guide, @kirocrew-mate — not configured; work proceeded with the tools available.
