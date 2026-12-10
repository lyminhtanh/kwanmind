# 0055 — Narrow dock is two rows, wrap-only; Undo/Redo never folded or scrolled away

Status: accepted (PO decision, dock ≤480px; amends ADR 0013 and ADR 0048).

Amends ADR 0013 (narrow consolidation) and ADR 0048 (dock labels):

1. At ≤480px outside mini-dock (focus) and Easy Read, the dock is **two rows,
   wrapping, with no horizontal scroll**: row 1 = Hoàn tác / Làm lại /
   Vừa khung / Về gốc (always visible); row 2 = Mức chi tiết segmented
   (Gọn/Chi tiết/Đầy đủ) + ⋯ "Thu phóng". Easy Read already wraps (kept);
   mini-dock unchanged.
2. **Invariant (amended by ADR 0067):** Hoàn tác and Làm lại are never folded into ⋯ and never
   scrolled away **except** in the user-collapsed dock pill, where both stay visible and tappable.
   scrolled out of view at any width. Feedback round 13 felt Undo was lost:
   evidence shows Undo was always rendered, but `overflow-x: auto` with
   `flex: none` children hid trailing buttons off-screen with no scroll cue,
   and Redo really was folded into ⋯ — together they read as "lost buttons".
   This ADR removes both causes.
3. At narrow widths the dock ⋯ popover holds only Phóng to / Thu nhỏ
   (Thu phóng group); its label is shortened from "Thu phóng và Làm lại" /
   "Zoom and redo" to "Thu phóng" / "Zoom" (the ADR 0048 sentence is amended
   accordingly). The ⋯ button always carries visible text, never ⋯ alone.
4. Every narrow dock and popover tap target is **≥48×48px** (segmented cells
   ≥48px high), not only in Easy Read. The detail note stays tooltip-only at
   ≤640px (unchanged from ADR 0048).

Acceptance (e2e at 360px): (a) the four row-1 buttons are visible with no
dock scrolling, (b) the dock has no horizontal overflow, (c) measured button
sizes are ≥48px.
