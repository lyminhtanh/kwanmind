# 0135 — Easy Read desktop rerun fixes (V5/N1/N2/N3, V8 zoom readout, V10/C6 verification)

Status: Accepted (audit rerun A-desktop + C-surfaces desktop items, 2026-12-14). Amends ADR 0131/0133 decor only; no state change.

## Decision

1. **V5 ⋯ popover ceiling follows the measured topbar.** `.km-displaypop`
   max-height is `100dvh − --km-top-h − space-md*2` (the topbar height is
   already measured into `--km-top-h` by the ResizeObserver), with internal
   scroll — the fixed `640px`/`120px` constants assumed a topbar height the
   ON layout exceeds, so the menu bottom could pass the viewport. Every item
   stays reachable by scrolling inside the popover.
2. **N1 worded buttons size to their label (ON desktop).** The header
   Assistant button is `width:auto; flex:none; white-space:nowrap` at
   ≥721px like Trình bày/Xem thêm; height stays ≥48px. No more 52px
   two-line squeeze.
3. **N2 one visible Library label.** The short "Thư viện" span is hidden by
   default and only shown at ≤480px ON (where the full label yields); the
   aria-label already carries the full open/close wording.
4. **N3 theme pills ellipsise inside the pill.** Display-page segmented
   buttons get `min-width:0; overflow:hidden; text-overflow:ellipsis` and a
   `title` with the full label — long auto-theme wording truncates neatly
   inside its pill instead of spilling over neighbours.
5. **V8 zoom readout added ON desktop; Root/Hide kept.** The ON (easy,
   non-narrow) dock zoom segmented gains the same `%` readout button OFF
   desktop already had (opens the shared zoom popover), so ON users have a
   zoom anchor. "Về gốc" (Root) and "Ẩn thanh công cụ" (Hide) stay: Hide is
   the only way to collapse the dock and Root is a pre-ADR-0131 canvas
   action, not chrome clutter; removing either would lose function, so the
   deviation from the ADR 0131 checklist is recorded here rather than
   silently kept.
6. **V10 minimap:** gated render unchanged (only shows when the map exceeds
   the frame). Verification requires a zoomed-out/oversized map capture;
   no canvas/minimap logic change — if a future capture shows it covering
   controls, that is a separate fix.
7. **C6 Present Toy room contrast:** ADR 0134 set out-of-step opacity 0.8,
   but blending primary text #1b2a5e at 0.8 over Toy-room tint fills on
   canvas #a9d4f5 measures only 6.2–6.6:1 (<7:1). Present mode dims via
   `.km-node.present-dim` (0.25 — the class present nodes actually carry;
   ADR 0134's branch-out rule does not apply to them), raised to 0.9:
   blended contrast ≥8.0:1 on tints/white (asserted in
   `toy-room-spec.test.mjs`); branch-out/ancestor rules align at 0.9/0.95.
   Steps still read via the current-node emphasis.

## Invariants

No new state, colours or tokens outside existing ones; OFF layout, canvas,
nodes and zoom behaviour unchanged. Mobile rules untouched except the
≤480px short Library label, which already existed.
