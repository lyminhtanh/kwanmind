# 0132 — Easy Read mobile layout: one-row ON dock/topbar, exact two-row OFF dock

Status: Accepted (audit B-mobile 2026-12-14, 4/10). Amends ADR 0131's mobile
layout delivery; ADR 0131 decisions unchanged.

## Decision

- **ON ≤480px**: the narrow dock is one priority row. `html.easy-read .km-dock`
  flex-wrap no longer overrides `.km-dock-narrow` nowrap (specificity fix), so
  the dock cannot break into 3–4 rows; the pill Trợ lý FAB sits above the
  one-row dock and never intersects Undo/Redo (ADR 0123 kept). Header Library
  button shows the short single-line label ("Thư viện"); the document title
  keeps `flex:1; min-width:0` with ellipsis and is never overlapped.
- **OFF ≤720px**: topbar is one flex row — icon-only Library, ellipsis title,
  compact save state, Bản đồ/Dàn ý segmented, Trình bày + ⋯ — never the
  three-zone grid wrapping five children into rows.
- **OFF ≤480px dock is exactly two rows**: row 1 = Gọn/Chi tiết/Đầy đủ
  segmented (left, full words) + Trợ lý pill rightmost with unwrapped label;
  row 2 = Hoàn tác/Làm lại + zoom segmented (− / Vừa khung / +). A
  `.km-dock-break` flex-basis item enforces the break instead of relying on
  natural wrapping; the dock uses a panel radius (not pill) so no row is
  clipped at the oval edge. Root-jump and toolbar-collapse leave the OFF
  narrow dock (still in the zoom popover / collapsed pill and on desktop).
- **Both modes ≤720px**: ⋯ is ≥48px; the ⋯ menu is height-capped below the
  topbar with internal scroll; the Thư viện scrim covers the full viewport
  strip above the canvas (drawer still starts below the topbar per
  GLOSSARY), the header stays tappable above the scrim and hides its Library
  label cluster while the drawer is open.

## Invariants

Canvas unchanged in both modes (ADR 0131); every target ≥48px; ON keeps its
word labels; no new colours outside existing tokens; no horizontal overflow
at 360px. Desktop layout unchanged.
