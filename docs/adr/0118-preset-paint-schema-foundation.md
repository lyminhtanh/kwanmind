# 0118 — Preset paint schema foundation (PR-0, đợt 6 stylesheet)

Status: accepted. Portable core rule: the six designer stylesheets are
built on one optional, preset-locked paint schema. Adding the fields
changes nothing visually for the 16 shipped presets.

## Schema (all optional, preset-locked, never stored in the map file)

On `BranchStyle` (`src/lib/branch-geometry.ts`):

- `specExact?: boolean` — when true, exact spec hexes are used as-is and
  the legacy automatic `shadeByLevel` darkening (`style-sheet.ts`) is NOT
  applied. `shadeByLevel` stays only for the legacy presets.
- `fillByDepth?: Partial<Record<number, "tint"|"solid"|"nodeBg"|"none">>`
  — `tint` = the branch tint colour (`BranchColor.tint`, carried on
  `BranchAssignment.tint`), `solid` = branch bg, `nodeBg` = palette
  nodeBg, `none` = label-on-line (no box). Applies at depth 1/2 for
  branches.
- `leafFill?: DepthFillKind` — leaf override (any depth).
- `radiiByDepth?: Partial<Record<number, [TL,TR,BR,BL]>>` — asymmetric
  corner radii per depth, CSS order.
- `borderWidthByDepth?: Partial<Record<number, number>>` — border width
  per depth. PO-S1: depth 2 keeps the SAME size as depth 1, border
  0.5px thinner, no shadow/glow. There is deliberately NO depth scale /
  sizeFactor field (the 90% scale is dropped).
- `tiltDeg?: number` — data only in PR-0. PO-S3: Steamboat tilt is
  geometric, in all three renderers, and lands in the Steamboat PR;
  PR-0 only makes the schema ready for it.

On `CanvasStyleColors` (`src/lib/canvas-styles.ts`):

- `subColor?: string` — subtitle colour; absent = legacy `nodeText` at
  0.7 opacity. Subtitle wrap to 2 lines is a separate PR, not PR-0.
- `selectionColor?: string` — selection colour; absent = global `--focus`.
  Used only for border/selection, never for text.
- `selectionRing?: { width?: number; glow?: boolean; doubleRing?: boolean }`
  — minimal ring params for future presets (e.g. Steamboat double ring).

Defaults: every field absent = the exact pre-PR-0 paint for all 16
presets (guarded by the snapshot unit test in
`builtin-stylesheets.test.mjs`).

## Decisions carried in (PO-S2/S4/S5/S6/S7)

- All shape decisions are pure functions of `(presetId, topicId, depth,
  rect)`, seeded by node id (`hash01`/`jitterFor`) — never by render
  order. Orb visibility follows displayed title length; Lantern caps are
  geometry in `branch-geometry`; `leafPad8` keeps its current position in
  sizing (`node-size.ts`, after clamp).
- Subtitle 2-line wrap is split into its own PR (not in PR-0).

## PO-S8: six replacement hexes (border/selection only, text unchanged)

Recorded for the future spec-exact presets; no shipped preset uses them
in PR-0. Minimum-darkened so each reaches the 3:1 non-text gate against
its canvas:

| Pair | Spec hex | Replacement | Ratio vs canvas |
|---|---|---|---|
| Meadow border | #5E9E5A | #558e51 | 3.52 |
| Meadow border | #E58F65 | #b77251 | 3.42 |
| Meadow border | #D9A82E | #ae8625 | 3.04 |
| Toy border | #38B24A | #277d34 | 3.30 |
| Toy border | #E8392E | #d13329 | 3.18 |
| Toy selection | #FF5A1F | #b23f16 | 3.71 |

## Threading

`resolveDepthPaint(style, depth, isLeaf)` (`branch-geometry.ts`) is the
single pure resolver. `nodePaint` (`export-image.ts`) applies it and is
shared by PNG (`buildMapSvg`, asymmetric path via
`roundedRectPathAsym`) and PDF (`export-pdf.ts`, same asym path with
corner order flipped for bottom-up coordinates); the screen node style
in `mindmap-studio.tsx` applies the same resolver (fill, border width,
CSS radii, selection ring, subtitle colour). No node-size/layout change:
PR-0 does not scale depth 2 (PO-S1) and keeps `leafPad8` where it is.

Not threaded in PR-0 (by design): geometric Steamboat tilt (data field
only), subtitle 2-line wrap (separate PR).
