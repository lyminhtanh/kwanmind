# Dàn ý fix round 3 — 2026-12-15

Local bounded server `http://127.0.0.1:3136` (worktree `kwanmind-fix-r3`, branch `fix/outline-reaudit-r3`, base `origin/main` incl. #560/#561/#563). EN locale via `kwanmind.uiLang=en`. Touch contexts: `is_mobile + has_touch`, DSF 2, `(pointer: coarse) === true` measured.

## Blocker 1 — keyboard hint bubble: FIXED

The fixed black smart-chip (hint id `outline`) is no longer a fixed overlay: on fine pointers it renders in-flow (`.km-smartchip-outline`, static, reserved layout space above the dock, dismissable as before), and it is hidden entirely on `(pointer: coarse)` (media query, on top of the existing JS coarse gate); the inline keys-hint line inside the Dàn ý panel is likewise coarse-hidden. Desktop + mobile screenshots show no bubble over rows, dock or Export; DOM: no visible outline chip at 390/360 touch (`display:none`/absent), inline keys-hint `display:none` on coarse.

![Desktop 1440: no hint bubble over rows or dock](/docs/audits/outline-fix-r3-2026-12-15/shots/D1-desktop-default.png)

![Mobile 360 touch: no hint bubble over rows/dock](/docs/audits/outline-fix-r3-2026-12-15/shots/M360-1-default.png)

## Blocker 2 — level cue glued / clipped: FIXED

Level cue now carries a left token border + token margins on both sides ("has a definition │ 1.1.1", and separated from the topic text too). The trailing cluster wraps inside the row: extras is a wrapping inline-flex with `min-width:0`, the second-language line basis is `calc(100% - var(--space-xl))`, and nested lists `flex:1 1 calc(100% - var(--space-xs)*6); min-width:0` (they previously refused to shrink below content width). Measured: every `.km-ol li` has `scrollWidth <= clientWidth` at 360 and 390 (`rowsOverflow: []`); document `scrollWidth == clientWidth` at 1440/390/360.

![Mobile 390: extras + level inside the row, separated](/docs/audits/outline-fix-r3-2026-12-15/shots/M390-1-default.png)

## Blocker 3 — "has a definition" clutter: FIXED

Extras text label now renders only on the selected row; all other rows show the glyph only, with the full label kept in `title`/`aria-label` and in the SR label (`srLabel` unchanged). DOM check desktop: exactly one `.km-ol-extra-label` ("has a definition", the selected row). VI/EN strings untouched and already paired in `strings.ts`.

![Desktop: full extras text only on the selected row, glyphs elsewhere](/docs/audits/outline-fix-r3-2026-12-15/shots/D1-desktop-default.png)

## Blocker 4 — mobile header map name: FIXED

At ≤480px the name now out-specifies the earlier nowrap rules in both Easy Read modes: wraps (`white-space:normal`, `overflow-wrap:anywhere`), up to 4 lines at `calc(var(--text-caption) * 0.9)`. Measured: "Vietnam Through Its Three Regions" fully visible — 2 lines at 390, 3 lines at 360 (title height 50px), no ellipsis.

![Mobile 360: full map name visible in the header](/docs/audits/outline-fix-r3-2026-12-15/shots/M360-1-default.png)

## Gates

- `npm run lint` — 0 errors (133 pre-existing warnings, unchanged count class).
- `npm run typecheck` — green.
- `npm run test:unit` — green (0 fail).
- `npm test` not run locally (long); CI `test` check is the merge gate.
- Diff grep for the forbidden reference-app name: 0 hits.
- Files changed: `/home/lmt/workplace/kwanmind-fix-r3/src/components/studio/HintBanner.tsx`, `/home/lmt/workplace/kwanmind-fix-r3/src/components/studio/OutlineView.tsx`, `/home/lmt/workplace/kwanmind-fix-r3/src/app/globals.css`, plus this audit folder. No files from PR #562 touched.
