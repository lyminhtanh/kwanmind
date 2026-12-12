# ADR 0121 — Preset tone lists derive from the preset definitions

## Context

The pre-paint theme init script (`THEME_INIT_SCRIPT`, formerly in
`src/lib/theme.ts`) carried hand-written `darkIds`/`lightIds` arrays with
only the ten original presets. The six designer presets added by ADR 0107
(meadow-wind, lantern-night, toy-room, headquarters, royal-twilight,
steamboat-ink) were missing, so with Theme = System/auto their tone fell
back to the OS preference at first paint: e.g. Toy room (light) on a dark
OS painted dark chrome — visibly wrong in Present mode, where the stage is
transparent and chrome tokens show through. `BUILTIN_STAGE_STYLES` in
`canvas-styles.ts` had the same stale hand-written list.

## Decision

- The single source of preset tone is the `tone` field on each entry of
  `BUILTIN_STYLESHEETS` (`src/lib/builtin-stylesheets.ts`).
- `PRESET_TONE_IDS` derives light/dark id lists from that field, and
  `THEME_INIT_SCRIPT` is built by `buildThemeInitScript(darkIds, lightIds)`
  in `theme.ts` with those derived lists. Adding a preset needs no edit in
  `theme.ts`.
- `BUILTIN_STAGE_STYLES` is a re-export of `BUILTIN_STYLESHEET_IDS`.
- A unit test executes the init script for every preset on both OS sides
  and asserts `data-theme` equals the preset tone.

## Consequences

Runtime behaviour is unchanged apart from the bug fix: explicit Theme still
wins, auto still follows the preset tone (ADR 0106), OS still breaks ties
only when no preset is known.
