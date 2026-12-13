# ADR 0125 — Lantern night spec-exact (Style 2)

Date: 2026-12-13. Builds on the PR-0 schema (ADR 0118) and the Meadow (ADR 0122) / Toy (ADR 0124) spec-exact pattern. Scope: `lantern-night` only; no other preset or layout changes.

## Decision (PO-confirmed)

- No 90% depth scale: depth-2 nodes are the same size as depth-1; only the border thins by 0.5px (1.5 → 1). No shadow/glow on depth ≥1.
- Spec hexes are the standard. The only exceptions are the two R7 contrast failures below, fixed by the smallest measured lightening.

## Paint (spec hexes)

- Canvas `#1C1626`; root rounded-rect r14, fill `#C8392F`, text `#FFF3DC`, glow `0 0 10px #C8392F@25%`, plus two amber caps 20×6 r2 centred on the top/bottom root edges (geometry in all three renderers: screen spans positioned from `rootCaps`, PNG rects, PDF rounded-rect paths via `rootCapsFor`).
- Palette border/fill: `#F5A04A/#3B2616`, `#4FB6AE/#12383A`, `#E86F8B/#4A1F2E`, `#8E86E6/#2A2650`; d1/d2 fill = tint, text = node text `#F6EBD6`.
- d1 r10 border 1.5; d2 r10 border 1 (same size as d1); leaf r8 fill `#2A2236` border 1.
- Text `#F6EBD6`, sub `#BDAE98` (via `subColor`), selection `#FFF6E0` 2px + glow (via `selectionColor`/`selectionRing`).

## R7 contrast exceptions (smallest fix, measured with the repo WCAG formula)

| Pair | Spec ratio | Fix | New ratio |
|---|---|---|---|
| Leaf border `#5A4B66` vs canvas `#1C1626` | 2.21 (<3) | lighten → `#6E6178` | 3.06 |
| Amber cap `#F5A04A` vs root `#C8392F` (cap sits on the root edge) | 2.45 (<3) | lighten → `#F8BA7B` | 3.01 (10.32 vs canvas) |

All other spec pairs pass as-is: text on tints ≥10.76:1, sub on tints ≥5.85:1 and on leaf fill 7.01:1, root text on root fill 4.68:1, borders vs canvas 5.62–8.40:1, selection vs canvas 16.37:1, branch line `#7C6A88` vs canvas 3.59:1. Note: the leaf border vs its own fill (`#6E6178` on `#2A2236` ≈ 2.2:1) is below 3:1 but the R7 gate stated for this work is border vs canvas; recorded here as a known residual, not silently passed off.

## Branches (C13/C14)

- True quadratic swag (`kind: "swag"`): control point below the chord by an absolute 12–30px, seeded by node id (`jitter.sag`), along the downward chord normal. Shared by screen/PNG (`connectorPath` Q segment) and PDF (`connectorPoints` quadratic sampling).
- Fixed colour `#7C6A88` (`fixedLine` → palette line), width 1.5px at every depth (`edgeWidthByDepth`).
- Bead: diameter locked 6px (r3), at the quadratic's lowest point, only primary (depth 1) + secondary (depth 2); dense branches (>16 descendants) drop the bead as before.
- Tertiary (depth ≥3): dotted `3 3` in screen CSS, PNG `stroke-dasharray`, PDF dash polyline (3 on / 3 off; link dashes keep their separate 5/4).

## FALLBACK declarations

- MATCH: swag quadratic, bead, dotted tertiary, caps, glow (screen CSS box-shadow; PNG blurred rect via `feGaussianBlur`), radii/borders/tint/sub/selection — all three renderers.
- FALLBACK (PDF only): the root glow blur cannot be rendered by pdf-lib; PDF draws an expanded rounded rect at 25% opacity behind the root instead. No S-curve/no-bead fallback was needed anywhere — all three renderers draw the quadratic swag and bead.

## Gates

lint/typecheck/unit results are reported in the PR body (honest values, including any pre-existing failures).
