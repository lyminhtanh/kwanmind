# Large-map navigation: fit min-zoom, jump-to-branch, presentation start (ADR 0071)

Verified against `origin/main` (47f9687) while writing this ADR; synthesis items #3
+ #4 and flows 2/4/23 in the end-user synthesis report cited an older line numbering,
but every substance claim below was re-checked in current code:

- `fitView` (`src/lib/mindmap.ts:409-422`) already computes the correct framing zoom
  for both axes, then clamps it: `Math.min(1.5, Math.max(0.3, ...))`. A map needing
  zoom 0.1 to fit is therefore shown at 0.3 — cropped, not fitted. "Fit" lies.
- Manual zoom has the same 0.3 floor (`clampZoom`, `mindmap-studio.tsx:2629`;
  dock zoom-out `Math.max(0.3, ...)`), which is fine for editing.
- Presentation steps always start at the overview pseudo-step
  (`buildPresentationSteps`, `mindmap.ts:586-600`; `enterPresentation` sets
  `presentIndex(0)`), and `framePresentationStep` already knows how to frame one
  topic + parent + children — the camera machinery for jump-to-branch exists, it is
  just never offered outside presentation.
- Focus branch (`setFocusedBranchId`, `mindmap-studio.tsx:1395,2054`) only dims
  out-of-branch nodes (`branchFocusRoles`); it never moves the camera.
- There is no minimap anywhere (no `MiniMap` import in the studio).

## Decisions

- **Two min-zoom floors, by intent (amends PO-CV1's fit clamp in ADR 0067's
  fit-centring decision):** the *fit/computed-framing* floor drops from 0.3 to
  **0.05**, so Fit, first-load framing, balanced/radial mode-switch framing, and
  presentation framing can always actually fit their bounds. *Manual* zoom
  (pinch, wheel, dock −/+) keeps the **0.3 floor** while editing — below 0.3 text is
  unreadable and node hit-targets collapse, so a user zooming out by hand stops at
  the legibility floor; the Fit button remains the one-tap way to the true overview.
  When the computed fit zoom is < 0.3 the canvas is in "overview" territory: nodes
  render as coloured pills/blocks at that scale (existing small-zoom rendering),
  and tapping a node there behaves as jump-to-branch (below), not as entering text
  edit. Implementation note: the floor becomes a named constant passed to `fitView`
  (fit callers) vs `clampZoom` (manual callers); `framePresentationStep`'s own
  `Math.min(2, Math.max(0.3, fit.zoom))` re-clamp must use the fit floor too, or
  presentation of a large map stays cropped.
- **Jump-to-branch = camera-on-focus, reusing the presentation framer; no minimap
  for now.** Activating Focus branch (toggle in the ⋯ menu / `F` key path today)
  additionally animates the camera to frame the focused branch (ancestors + branch subtree bounds, same `fitView` + `animatePresentationTo` path
  `framePresentationStep` uses, respecting `prefers-reduced-motion`). Clicking a
  row in the Outline already navigates by selection; selecting a node from the
  outline while in map view centres it the same way. A minimap is **deferred,
  not rejected**: on a several-hundred-node SVG tree it is a second full render
  of the map, it is near-useless at touch sizes, and camera-on-focus + outline
  jumps cover the reported pain ("pan far = lost", "focus branch only dims") at a
  fraction of the cost. Revisit only if a post-implementation PO round still
  reports being lost on large maps.
- **Presentation starts where the user is, and nodes are clickable during it:**
  `enterPresentation` starts at the step of the currently selected topic when one
  is selected (and visible at the presentation `maxLevel`), otherwise at the
  overview step as today — the presenter who selected a branch in the editor
  should not be forced through a whole-map overview and hundreds of Next presses
  to reach it. During the overview step (and any step), clicking a visible node
  jumps directly to that node's step. The step list itself (`buildPresentationSteps`)
  is unchanged — one step per topic stays the spine; this ADR adds entry points,
  not a branching-step model. Exit/restore behaviour is untouched.

## Consequences

Fit becomes truthful on maps of any size: a 500-node map fits at its real zoom
(e.g. 0.08) instead of cropping at 0.3. The manual-zoom floor keeps editing sane.
Camera-on-focus reuses tested presentation framing code, so the new behaviour is
mostly wiring, and `prefers-reduced-motion` handling comes free. Known cost: at
fit zoom < 0.3 the tree is a coloured-block overview — labels will be illegible by
design; the outline and jump-to-branch are the reading paths at that scale, which
matches the existing outline-first thresholds (ADR 0024). Untested here: this ADR
is decision-only; the implementing PR must cover the fit-floor split and the
presentation entry-point choice with tests, including a >0.3-floor regression case
(bounds needing zoom < 0.3 must now fit, not crop).
