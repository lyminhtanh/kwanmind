# 0043 — CTA labels visible by default; 48px control token

Status: accepted (PO audit CTA, implemented with this ADR).

Text labels under/beside icons in the header, dock and node floatbar are
visible by default — no longer gated on Easy Read (`km-easy-label` /
`km-docklab` were `display:none` until `html.easy-read`). Easy Read remains
a magnification mode (larger text/targets); it no longer controls whether
a new user can see what a button does. Labels are short words under the
glyph (icon + text stacked), keeping the canvas-first one-row header —
no second header row, no wider chrome.

Tap targets: `--control-min` rises 40px → 48px, so every button using the
token meets 48px by default. The node collapse `+/−` circle keeps its
16px visual ring but gains a 48px hit area via an expanded `::after`.

The multi-select badge `●` becomes `×n` text. The vague menu entry
"File bản đồ" / "Map file" is renamed "Nhập/Xuất file bản đồ" /
"Import/export map file" (VI+EN together). The Display popover gains
separator grouping (canvas / layout+language / readability) between its
existing labelled sections. The dock zoom `⋯` button and the −/＋/Fit
buttons carry visible text labels.

Label colour is `inherit` (`--ink` on `--chip`/`--bg`): ≥12:1 contrast in
light and dark themes, verified against tokens.css values.

Gate for future CTAs (from the PO audit): declared frequency, visible
default label, ≥48px target, grouped menus >7 items, one canonical home
per action, real `disabled` with a reason, no width-dependent hiding of
primary actions without declaration, glyphs never the only label.
