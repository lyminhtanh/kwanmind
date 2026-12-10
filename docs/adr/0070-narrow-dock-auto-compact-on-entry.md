# 0070 — Narrow dock auto-compacts on entry to ≤480px; tap expands; Fit stays in the pill

Status: accepted (mobile simplification; amends ADR 0067 decision 2 “never auto-hide” and ADR 0055 two-row default).

## Decision

1. **Auto-compact on narrow entry**: first load at ≤480px, and every crossing into ≤480px, starts with the dock collapsed to the ADR 0067 pill (Hoàn tác/Undo, Làm lại/Redo, Vừa khung/Fit, Hiện thanh công cụ/Show toolbar — all with visible text labels, ≥48px targets). Crossing back above 480px restores the full dock. Within a narrow session the user’s expand/collapse choice is respected; no timed auto-hide.
2. **Expand on tap**: the “Hiện thanh công cụ”/“Show toolbar” button (≥48px) expands the full two-row dock (ADR 0055 layout, all actions reachable, labels visible); “Ẩn thanh công cụ”/“Hide toolbar” collapses again.
3. **Nothing is folded away**: the pill adds Fit beside Undo/Redo so the most-used canvas action stays one tap away without expanding. Detail-level segmented, zoom popover and “Về gốc” remain reachable after one expand tap.
4. **Canvas reclaim**: measured dock height (ADR 0067) already drives fit inset and canvas bottom pad, so the 1-row pill returns screen height to the canvas; at ≤480px the mobile contextual floatbar docks just above the pill height instead of the former 140px two-row offset (CSS `:has(.km-dockw-collapsed)`, tokens only).

## Consequences

- E2e (`e2e/fit-dock.spec.ts`): at 360px the dock starts collapsed with Undo/Redo/Fit visible ≥48px; expanding restores the full dock; collapsing returns to the pill. Desktop (1200px) unchanged: full dock by default.
- Strings reuse existing VI+EN `showToolbar`/`hideToolbar`/`fit` (no new strings).
- No map data/format change.
