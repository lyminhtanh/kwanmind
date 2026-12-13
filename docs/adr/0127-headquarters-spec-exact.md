# ADR 0127 — Headquarters spec-exact (Style 4)

Date: 2026-12-13. Builds on PR-0 schema (ADR 0118) and Meadow/Toy/Lantern/Royal spec pattern (0122/0124/0125/0126). Scope: `headquarters` only. PR #515 (parallel session) not merged at branch cut; conflicts left to merge step.

## Decision (PO-confirmed)

- No 90% depth scale: d2 same size as d1; only border thins 0.5px (1.5 → 1), no glow on d2.
- Spec hexes are standard except the single R7 failure below (smallest fix, measured).

## Paint

- Canvas `#16143A`. Palette border/fill: `#FFC83D/#3A3010`, `#5C9DFF/#14284F`, `#F0503A/#4A1C16`, `#A56BE8/#2C1A4F`, `#5CC15A/#16381A`; d1/d2 fill=tint, text `#F0ECFF`.
- Root orb CONDITIONAL (PO-S4): displayed primary title (NFC) ≤12 chars → circle 44×44 at the sizing tier (`node-size`/`topicSize`, threaded through all layout engines + export sizes); longer → pill (999 radii). Fill `#EDE7FF`, text `#16143A`, inner ring 1.5px `rgba(165,107,232,0.6)` inset 6px, glow `0 0 12px rgba(165,107,232,0.3)` — screen (CSS `::after` ring + rootSolid shadow), PNG (SVG circle + glow filter), PDF (drawCircle ring + glow path).
- d1 pill border 1.5 tint, glow `0 0 12px <branch>@30%` (`glowByDepth` in nodePaint + screen inline shadow); d2 pill border 1, tint, no glow, same size. Leaf pill fill `#221F52`, border 1px (see R7).
- Text `#F0ECFF`, sub `#B4AEE0` (subColor), selection `#FFFFFF` 2px + glow (selectionColor/selectionRing).

## R7 contrast exception (measured, repo WCAG formula)

| Pair | Spec ratio | Fix | New ratio |
|---|---|---|---|
| Leaf border `#4A4690` vs canvas `#16143A` | 2.15 (<3) | lighten ×1.28 → `#5E59B8` | 3.01 |

All other pairs pass as-is: borders vs canvas 4.91–11.36, text on tints 11.24–13.27, sub on tints/leaf ≥6.25, root text 14.62, primary line `#6F6BB0` 3.69, selection white 17.57. Lightened leaf border vs its own fill `#221F52` ≈2.8:1 is below 3 but the R7 gate is border vs canvas; recorded as known residual.

## Branches (C9/C14)

- Straight 1.5px at every depth (`wMin=wBase=wMax=1.5` + `edgeWidthByDepth`), seeded anchor jitter by node id (uneven angles). Primary line neutral `#6F6BB0` (`neutralRootLine`, depth 1 only); deeper = branch colour.
- Star LOCKED: diameter 5px (r 2.5), fill `#EDE7FF` (`starColor`), at the exact straight midpoint, primary (depth-1) only. The old QA enlargement (r≥7 + perpendicular offset, ADR 0115) is removed per spec — verified in `headquarters-spec.test.mjs` over 100 ids (midpoint exact, deep branches bare).

## FALLBACK declarations

- MATCH: conditional orb sizing+ring+glow, palette tint/borders by depth, d1 glow, leaf fill/border, neutral primary + locked star, sub/selection — screen, PNG, PDF all draw orb/glow/star, so no per-renderer fallback was needed.
- FALLBACK: (a) dense branches (>16 descendants) drop the star (plain straight 1.5px) in all renderers, as before; (b) editing/image roots never orb (sizing guard) — pill instead; (c) selection glow is screen-only (export has no selection), as in other spec-exact presets. If a future renderer cannot draw orb/glow, its fallback is straight S-curve 2px, no stars, root always pill — declared here, not needed today.

## Gates

Reported in PR body (honest values incl. pre-existing failures).
