# ADR 0122 — Meadow wind spec-exact paint (stylesheet đợt 6 bộ, Style 1)

Status: accepted. Builds on ADR 0118 (PR-0 paint schema fields), ADR 0108/0109/0114 (taper), PO-S8 hex replacements from the 2026-12-13 Bước-0 audit, and the user decisions below. Only preset `meadow-wind` changes; no layout algorithm change except shelf length follows the label rect.

## Decisions

1. **No 90% depth scale.** Depth-2 nodes are the same size as depth-1; only the border is 0.5px thinner (`borderWidthByDepth {0:0, 1:2, 2:1.5, 3:1.5}`), no shadow/glow. This supersedes PO-S1's scale option for Meadow.
2. **Spec hexes are canonical; three border/line hexes replaced for contrast** (PO-S8, smallest change, measured vs canvas `#F1F5E6`, gate ≥3:1 for border/selection):
   - `#5E9E5A` → `#558e51` (3.52:1)
   - `#E58F65` → `#b77251` (3.42:1)
   - `#D9A82E` → `#ae8625` (3.04:1)
   - `#4A90B8` kept (already ≥3:1). Selection `#E4572E` kept (3.32:1 vs canvas).
   Tints stay exactly spec: `#DDEBD3/#D6E9F2/#F9E0D2/#F7EBC4`. Text `#26352E` on every tint ≥7:1 (gate amended for specExact presets: nodeText-on-tint, border-vs-canvas; white-on-bg no longer applies).
3. **Root:** ellipse radii `[18,18,6,6]`, fill `#2F6B5E`, text `#FFFDF2`, no border (borderWidth 0). Replaces `rootSolid #1f4d3a/#ffffff` + forced `border-radius:999`. Export (PNG/PDF via `nodePaint` + `rootSolid` palette field) paints the same.
4. **Depths 1–3 have no label box** (`labelOnLine:"all"`, leafFill none); title weight 500 on-line (`globals.css` meadow rule). **Exception kept:** topics with Việc (done), image or attachments stay boxed (`isLabelOnLine` false) and take the tint fill (`fillByDepth` 1/2 = tint) — documented, not a spec miss.
5. **Primary connector:** filled tapered path 12px→2px (`TAPER_*`), two edges curve differently via a seeded phase (`hash01(preset:topic:taperPhase)`, node-id pure; centreline/endpoints unchanged, ADR 0108). Ends in a **horizontal shelf 2px thick, width = label width, min 60px** (`shelfByDepth[1]`).
6. **Secondary:** 2.5px curve (`edgeWidthByDepth[2]`), shelf/underline 2.5px. **Tertiary (3+):** 1.5px curve into underline thickness 1.5px, width = text+8px approximated as rect−24+8 (renderer has rect, not measured text — FALLBACK approximation, see compliance table).
7. **Subtitle** `#5B6B61` via `subColor` (ADR 0118, wired in screen/PNG/PDF). **Selection:** 3px underline `#E4572E` (`selectionColor` + `selectionUnderline`) for on-line nodes; boxed nodes keep the outline ring in that colour.
8. **Asymmetry seed** stays per node id in `branch-geometry` (PO-S2); shelf is horizontal by spec (label-width exception), endpoints invariant.

## Fallback

If the filled taper cannot be drawn in an export surface, the fallback is constant 4/2.5/1.5px round-cap strokes. Not needed: taper is a shared `d` string drawn by screen SVG, PNG and PDF alike (verified in this PR's export code paths), so no FALLBACK is taken except the text+8 rect approximation in (6).

## Consequences

- `assignBranchColors` with `specExact` keeps bg unshaded; `lineColorFor` returns bg unchanged (all ≥3:1 on canvas).
- Existing Meadow maps change appearance (intended spec landing); other 15 presets untouched.
