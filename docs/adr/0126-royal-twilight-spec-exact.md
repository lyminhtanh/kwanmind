# ADR 0126 — Royal twilight spec-exact (Style 5)

Date: 2026-12-13. Builds on the PR-0 schema (ADR 0118) and the Meadow (ADR 0122) / Toy (ADR 0124) / Lantern (ADR 0125) spec-exact pattern. Scope: `royal-twilight` only; no other preset or layout changes. Branch cut from current `origin/main` (includes PR #517 Lantern); PR #515 (parallel session, touches mindmap-studio/globals) is not merged yet — conflicts, if any, are left to the merge step.

## Decision (PO-confirmed)

- No 90% depth scale: depth-2 nodes are the same size as depth-1; only the border thins by 0.5px (1.5 → 1). No shadow/glow on depth ≥1.
- Spec hexes are the standard. The only exception is the R7 contrast failure below, fixed by the smallest measured lightening.

## Paint (spec hexes)

- Canvas `#121C4A`. Root arched [22,22,4,4] (top corners clamped to height/2 by the shared rounded-rect path), fill `#F2C14E`, text `#121C4A`, no border (`rootSolid` + `radiiByDepth[0]` in screen/PNG/PDF via the PR-0 root paint).
- Palette border/fill: `#F28AB2/#3D2150`, `#7CC8F2/#153A5C`, `#4FC9A0/#123D3A`, `#A98BFF/#2B2260`; d1/d2 fill = tint (`fillByDepth`), text = `#FFF7E0`.
- d1 arched [13,13,3,3] border 1.5; d2 arched [11,11,3,3] border 1 (same size as d1); leaf arched [9,9,2,2] fill `#1F2C6B` (`leafFill: nodeBg`) border 1.
- Text `#FFF7E0`, sub `#B8C0E6` (via `subColor`), selection `#FFFFFF` 2px + glow `0 0 8px #F2C14E` (via `selectionColor`/`selectionRing{glowColor}` — new optional field, parsed in canvas-styles, used on screen; absent elsewhere = legacy glow colour).

## R7 contrast exception (smallest fix, measured with the repo WCAG formula)

| Pair | Spec ratio | Fix | New ratio |
|---|---|---|---|
| Leaf border `#4A5BA8` vs canvas `#121C4A` | 2.60 (<3) | lighten 10% → `#5C6BB1` | 3.25 |

All other spec pairs pass as-is: text on tints 10.96–13.08:1, sub on tints 6.54–7.81:1 and on leaf fill 7.19:1, root text on root fill 9.70:1, borders vs canvas 6.06–8.83:1, line `#C9A94B` vs canvas 7.17:1, diamond `#F2C14E` vs canvas 9.70:1, selection white vs canvas 16.27:1. Note: the lightened leaf border vs its own fill (`#5C6BB1` on `#1F2C6B` ≈ 2.5:1) is below 3:1 but the R7 gate stated for this work is border vs canvas; recorded here as a known residual, not silently passed off.

## Branches (C3/C10/C14)

- S-curve cubic, gold `#C9A94B` (`goldLine`/`fixedLine`), width locked 1.2px at every depth (`wMin=wBase=wMax=1.2` + `edgeWidthByDepth` all 1.2) — the old descendant-count growth to 2.1 is gone for this preset.
- Ornaments by a single seed `hash01(presetId:childId:royalOrn)`: h < 0.30 → scroll curl, hook radius locked 8px, line width 1.2 (the connector width), side seeded separately (`royalCurlDir`, no mirroring); 0.30 ≤ h < 0.60 → diamond, size locked 7px (r 3.5), fill `#F2C14E`, at the cubic midpoint; otherwise plain. Never both on one branch (single-seed partition). Dense branches (>16 descendants) still drop ornaments, as before.
- Diamond is now drawn as a diamond polygon on screen (was a circle fallback) and filled `#F2C14E` in PNG/PDF (was the connector stroke colour).

## FALLBACK declarations

- MATCH: arched root/d1/d2/leaf radii, gold root fill, tint fills + borders, widths, curl/diamond geometry and proportions, sub/selection colours — screen, PNG and PDF (`connectorGeometry` shared; PDF samples the cubic/curl via `connectorPoints`).
- FALLBACK (plain gold S-curve, no ornaments): only where a branch is too short for a curl (<40px cubic length) or dense (>16 descendants) — the connector then renders as the plain gold S-curve with no ornament, in all three renderers. No renderer was found that cannot draw the ornaments, so no per-renderer S-curve fallback was needed. Selection glow is screen-only (export has no selection concept), as in the other spec-exact presets.

## Gates

lint/typecheck/unit results are reported in the PR body (honest values, including any pre-existing failures).
