# ADR 0111: Meadow brush taper 12px + no-box level-1, Lantern visible sag — amends ADR 0108/0109

Status: Accepted (audit-stylesheets-2026-12-12/A-meadow-lantern, designer mockup)

## Context
Audit scored Meadow 5/10 and Lantern 5.5/10 on live: Meadow taper invisible (ADR 0109 ~4px ceiling), level-1 still boxed (`labelMinDepth:2`), deep stroke 2px; Lantern sag near-straight, bead not visibly at lowest point, pill text unreadable (outline renderer never set preset `nodeText`, so theme ink leaked onto dark `nodeBg`).

## Decision
- Meadow taper root→depth1: filled path 12px at root → ~2px tip (`TAPER_ROOT_WIDTH=12`, `TAPER_TIP_WIDTH=2`), uneven edges (one edge swells ≤30%, other pinches, total width/centreline unchanged). Amends ADR 0109 §1 ceiling. Fallbacks unchanged: length <40px, self-intersection, non-depth-1.
- Meadow `labelMinDepth:1`: level-1 labels sit on the line with horizontal shelf, no box (root excepted). Root: new optional preset `rootSolid {bg,text}` paints a solid oval (no border); absent on other presets = legacy paint.
- Meadow deep stroke: `wMin/wBase 1.5` (leaf/deep), level-1 tip clamped 2–2.6px by taper.
- Lantern sag: control points lowered by `dist*(0.22+0.38*sag)` (seeded by node id via `jitterFor`), bead placed at cubic lowest point (t∈[0.15,0.85], else midpoint), radius ≥4.5px. Dotted leaf (`dashLeaf`) unchanged.
- Asymmetry visibility (`asym:true`, Meadow+Lantern): seeded length/angle jitter amplified on control points only (×1.8 length deviation, ×1.6 angle). Endpoints and layout unchanged, so anti-overlap layout is preserved. Width already scales with visible descendant count (`branchWidth`, ADR 0108 §4); leaf shelf already scales with label width.
- Lantern contrast: outline-mode nodes now explicitly paint `colors.nodeText` on `colors.nodeBg` (12.9:1 ≥7:1) in the screen renderer; export renderers already used preset text.

## Consequences
Old presets without `asym`/`rootSolid`/`labelMinDepth:1` render exactly as before.
