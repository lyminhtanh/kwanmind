# 0137 — EasyRead rerun3 polish: palette Ctrl+K hint, compact present bar, sheet scroll clearance

- Status: Accepted
- Amends: ADR 0134 §6 (present bar notes placement only). Audit:
  `audit-easyread-layout-2026-12-14/rerun3/C-surfaces/report.md` (8/10) items 1, 3, 4, 5.

## Decision

1. **Palette placeholder names the shortcut.** The palette search input's
   placeholder reads "… (Ctrl+K)" in both vi and en (`palettePlaceholder`), so a
   first-time user sees how to reopen the palette from the palette itself.
2. **Present bar is one compact row, not a stacked column.** Meta and controls
   share a single wrapping row; the progress hairline (4px) spans full width
   below them. The bar's height drops from ~140px to ~one control row, so a
   node near the canvas bottom edge is covered far less. Presentation steps,
   focus-centring, dimming (ADR 0136 §7) and every control are unchanged; the
   notes panel now sits just above the shorter bar.
3. **Mobile detail sheet keeps its first rows clear of the sticky head.**
   `scroll-padding-top` (head height + spacing) plus a small top padding on the
   ≤899px sheet, and `scroll-margin-top` on the first definition label, so
   "Định nghĩa (EN)" is never half-clipped under the sticky header when the
   sheet is scrolled. Bottom padding / safe-area behaviour (ADR 0134 §1)
   unchanged.

## Verified (e2e, clean storage, real clicks)

- Welcome yields to the sheet: finish onboarding (skip-all) on a clean profile
  → Welcome card shows → open Ngăn chi tiết via the header ⋯ menu → `.km-welcome`
  is gone and the sheet is operable → close the sheet → Welcome returns.
  (ADR 0135 §6 behaviour, now covered by a real-click test instead of code
  reading alone.)
- Palette placeholder contains "Ctrl+K"; present bar height is a single
  compact row; mobile sheet first label is fully below the sticky head at
  scroll top and after scrolling to the end.

## Invariants

Canvas, nodes, connectors, colours and zoom unchanged; no new tokens or state;
desktop detail column unchanged except the placeholder text and present-bar
layout.
