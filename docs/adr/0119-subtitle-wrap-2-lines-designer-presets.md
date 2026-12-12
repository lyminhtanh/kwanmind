# ADR 0119 — Subtitle wraps to 2 lines, designer presets only (opt-in)

Status: accepted. Spec source: PO C15 (6 designer stylesheets audit) — title wraps ≤3 lines, subtitle ≤2 lines, no ellipsis unless the text exceeds what 2 lines can hold (>60 characters in the spec's terms). This PR changes the subtitle path only; title behaviour is untouched. It is a separate PR from PR-0 (preset schema), and touches only the subtitle path so the two can merge in either order.

## Measurement first (before any change)

`nodeSizeFor` (auto-like layouts) reserved exactly 1 subtitle line always: `subLines ∈ {0,1}`, height `max(38, 15 + lines*18 + subLines*14)`, `AUTO_NODE_SUB_H = 14`. Measured on the current code with the Vietnam-three-regions style samples (primary "Miền Bắc", width 200):

| Subtitle | Today (1 line) | With wrap-2 |
|---|---|---|
| Short: "Ba miền" | height 47, subLines 1 | height 47, subLines 1 (unchanged) |
| Long: "Three regions of Vietnam are North Central South and delta" | height 47, subLines 1 (truncated with …) | height 61, subLines 2 (**+14 = exactly one subtitle line**) |
| Very long (>60 chars, 102) | height 47, subLines 1 | height 61, subLines 2, line 2 ellipsised |

## Decision: opt-in flag, designer presets only

Wrapping to a second line **does** change node height (+14px) and therefore auto-layout positions for nodes whose subtitle wraps — it is not free headroom. Per the user's ruling, the flag `BranchStyle.subtitleWrap2` (preset-locked, never stored in a map file) is set **only on the six ADR 0107 designer presets** (meadow-wind, lantern-night, toy-room, headquarters, royal-twilight, steamboat-ink). The ten original presets keep the legacy single-line subtitle and byte-identical heights (locked by unit test). In free layout (fixed 200×38) wrapping stays off in sizing and export, so a fixed box never overflows.

## Behaviour

- Sizing (`node-size.ts`): `subtitleLinesFor(text, charsPerLine, wrap2)` — off = 1; on = `wrapLines` capped at 2 lines at the subtitle measure (`charsPerLine + 8`, the 11px subtitle font used by exports). Height grows by exactly `AUTO_NODE_SUB_H` only when the subtitle actually reaches line 2.
- Screen (`globals.css`): `.km-node--subwrap .tx small` uses `line-clamp: 2` (auto layouts only, class added in studio when the preset locks the flag).
- PNG (`export-image.ts`) and PDF (`export-pdf.ts`): shared `subtitleExportLines` helper — legacy = one `truncateLabel` line; wrap2 = at most 2 wrapped lines, line 2 ending with `…` only when the text exceeds 2 lines (the >60-character spirit of C15/R6).
- Threading: the flag follows the existing `leafPad` path (layout engines → `nodeSizeFor`; `exportNodeSizes` → PNG/PDF).

## Tests

- `node-size.test.mjs`: flag off/absent = height and subLines unchanged; on + short subtitle = unchanged; on + long subtitle = 2 lines and height +14.
- `export-image.test.mjs`: legacy single truncated line; wrap2 = 2 lines with ellipsis only on line 2 for a >60-char subtitle; short subtitle untouched.
- `builtin-stylesheets.test.mjs`: flag locks on exactly the six designer presets.
