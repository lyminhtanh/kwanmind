# ADR 0150 — Chrome plan in the pure layer (addendum to ADR 0145)

Status: Accepted (refactor, no behaviour change). Addendum to ADR 0145's
"Platform adapters" section. Supersedes nothing.

## Decision

Mode-driven *structural* decisions — what hides or pins per Clean-vs-Easy-Read ×
form factor (header view seg/save chip/cloud+lock/clean buttons, breadcrumb,
minimap force-visibility, dock rows, library placement) — live in one pure
function, `chromePlan()` in `src/lib/layout-mode.ts` (extending the
`max-level.ts` pattern ADR 0145 already endorses). It takes the display
preference + measured viewport width (+ view/presentation/shared/mini/crumbs
flags) and returns a declarative `ChromePlan`. The studio and `Dock` render
the plan; they no longer re-derive mode×form-factor conditionals inline.

## What did not move

- `globals.css` keeps tokens and geometry: `.km-clean-mode` /
  `[data-mode]` hooks, media queries, tap targets, dock wrapping/ordering.
  The breakpoints in `chromePlan` mirror the CSS ones verbatim (720 / 899 /
  1024 / 1100 / 480 / 560) — change both together.
- Rendering, strings (VI+EN), and every visual value are unchanged; this is
  a relocation of existing conditionals, verified by before/after
  screenshots. `chromePlan` is covered by unit tests in
  `layout-mode.test.mjs` per mode × form factor.

## Why (ADR 0145 intent preserved)

The pure rule stays the portable core: a Flutter/Swift port needs
`chromePlan` + `effectiveMaxLevel` and can re-face them however it likes.
The app-specific face (CSS) got narrower — it now only consumes the hooks
the plan names — which is what ADR 0145's adapter section implied.
