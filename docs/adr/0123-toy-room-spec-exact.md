# ADR 0123 — Toy room spec-exact paint (stylesheet đợt 6, Style 3)

Status: accepted. Builds on ADR 0118 (PR-0 schema), ADR 0115 (jointed arms), ADR 0122 (pattern), PO-S8 contrast replacements and the decisions below. Only preset `toy-room` changes.

## Decisions

1. **No 90% scale; d2 same size as d1, border 0.5px thinner, no shadow/glow**: `borderWidthByDepth {0:3, 1:3, 2:2.5, 3+:2}`, `shadowByDepth {0:"0 4px 0 #1B2A5E", 1:"0 3px 0 #1B2A5E"}`; leaves white (`leafFill:"nodeBg"`) border 2 (`leafBorderWidth`).
2. **PO-S8 hex replacements** (measured vs canvas `#A9D4F5`, gate ≥3:1): red `#E8392E→#d13329` (3.18), green `#38B24A→#277d34` (3.30), selection `#FF5A1F→#b23f16` (3.71). Blue `#2F6FD6` (3.07) and purple `#7B4FC7` (3.55) already pass, kept. Tints exact: `#FFD9D4/#D3E4FB/#D2F0D8/#E6DCF7`; text `#1B2A5E` on every tint ≥10:1, on root `#FFD21F` 9.41:1. Sub `#4A5A8A`: ≥5.11:1 on tints/white where subtitles actually sit (4.30:1 against bare canvas — subtitles never render on canvas in this preset).
3. **Root**: r18 (`radiiByDepth[0]`), fill `#FFD21F`, border 3px `#1B2A5E`, hard shadow `0 4px 0 #1B2A5E`, text `#1B2A5E` — via extended `rootSolid {border,borderWidth,shadow}` painted identically on screen, PNG (`nodePaint`) and PDF.
4. **Branches**: straight segments only, fixed colour `#1B2A5E` (`fixedLine` → palette line at every depth), widths by depth `edgeWidthByDepth {1:4, 2:3.5, 3+:3}` (no descendant bonus). ~55% of branches (`kneeShare 0.55`, seed `hash01(toy-room:<id>:straight)`) get exactly one knee with bend 20–45° (offset `dist·t(1−t)·bendRad`, seeded t/sign — measured segment-angle sum ≈ bend); ball joint at the knee: r5 primary / r4 deeper, fill `#FFD21F`, stroke 2px `#1B2A5E` (`jointR/jointStroke` on the shared geometry, drawn by all three renderers). Absolutely no dots/beads.
5. **Nodes**: pill (existing `defaultShape`), d1/d2 tint fill, leaf white. Screen padding by depth (`paddingByDepth {1,2:[10,18]}`, `leafPadding [8,14]`) — FALLBACK: export keeps its uniform 12px text inset, so glyphs sit 6px closer to the edge in PNG/PDF while rect sizes are identical. Hard shadows parsed (`parseHardShadow`) and drawn in PNG + PDF; root shadow 4px, d1 3px, d2/leaf none.
6. **Text/sub/selection**: `#1B2A5E` / `subColor #4A5A8A` / `selectionColor #b23f16` (ADR 0118 fields, all renderers).

## Fallback

Jointed geometry is shared pure data (`connectorGeometry` → points/joints), drawn by screen SVG, PNG and PDF — no renderer needs the S-curve fallback. Only documented fallback is the export padding inset in (5).

## Consequences

- `specExact` keeps branch bg unshaded; border = bg, fill = tint, text never white-on-bg.
- Existing Toy maps change appearance (intended spec landing); other presets untouched. Locked by `toy-room-spec.test.mjs` + ADR 0123 cases in `branch-geometry.test.mjs`.
