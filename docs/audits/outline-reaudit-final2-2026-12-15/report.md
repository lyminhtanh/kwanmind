# Dàn ý final verification audit (round 4) — 2026-12-15

- Source: local bounded server `http://127.0.0.1:3140` (this worktree, origin/main incl. #567 hint chip in-flow + 20px check glyphs, #568 Enter-split e2e spec). Prior: `docs/audits/outline-reaudit-final-2026-12-15/report.md` (desktop 8.5, mobile 9.5).
- Method: Playwright Chromium; bounding boxes via `getBoundingClientRect()` + computed styles; Enter-split replayed exactly as in `e2e/outline-enter-split-reaudit.spec.ts` (click row → double-click → in-cell editor focused → caret End/middle → Enter/Alt+Enter → counts AFTER commit), plus screenshots embedded per finding below.

## Blocker 1 — desktop hint chip in-flow: PASS

`.km-smartchip` computed `position: static`, parent `.km-ol`, box x440 y405.1 w560 h60 (bottom 465.1). First three row boxes start at y497.3 / 563.5 / 629.8 → **0 overlaps** with any row, in both definitions-off and definitions-on states. It occupies reserved in-flow space between the "tap a topic to select it" line and the selected-row line; it covers nothing.

![Desktop definitions off: hint chip in-flow between toolbar line and selected row](/home/lmt/workplace/kwanmind-reaudit3/docs/audits/outline-reaudit-final2-2026-12-15/shots/D1-hint-default.png)

![Desktop definitions on: hint chip still static/in-flow, covering no row](/home/lmt/workplace/kwanmind-reaudit3/docs/audits/outline-reaudit-final2-2026-12-15/shots/D2-defs-on.png)

## Blocker 2 — done-check glyph ~20px in 48px hit area: PASS

Definitions ON, desktop: every outline checkbox measures 48x48px (`width/height: var(--control-min)`, `src/app/globals.css:1302`); the visible glyph is the centred `::before` box, exactly **20x20px** (`globals.css:1312`), with the ✓ drawn at 14px inside it (`:checked::after`, `:1314-1315`). In the shot, done rows (Phở, deep rows) show a small green square proportionate to row text — the round-3 ~40px black square is gone.

![Definitions on: done-check is a small ~20px green square inside the 48px hit area](/home/lmt/workplace/kwanmind-reaudit3/docs/audits/outline-reaudit-final2-2026-12-15/shots/D2-defs-on.png)

## Blocker 3 — Enter-split after commit: PASS

Replayed against the e2e spec expectations, counting rows **after** commit (Control+Enter), because during editing the original row renders as the input so the visible count is unchanged (the round-3 28→28 artifact):

| Case | During edit | After commit | Spec expectation |
| --- | --- | --- | --- |
| Child row 3, End + Enter | editor = "Ý mới", rows 28 | **29** (28→29) | split, +1 ✓ |
| Child row 3, caret middle (pos 5 of "Token phần hai") + Enter | editor = "phần hai", rows 28 | **29**, original keeps "Token" | split at caret ✓ |
| Child row 3, End + Alt+Enter | editor = "Ý mới", rows 28 | **29** | split like Enter ✓ |
| Root row 1, End + Enter | editor closed | **28** (unchanged) | no-split by design ✓ (root has no sibling; spec documents this, not counted as fail) |

![Enter-split at End on child row: new sibling "Ý mới" being edited](/home/lmt/workplace/kwanmind-reaudit3/docs/audits/outline-reaudit-final2-2026-12-15/shots/enter-end-child.png)

![Enter-split at caret middle: second half "phần hai" in the editor](/home/lmt/workplace/kwanmind-reaudit3/docs/audits/outline-reaudit-final2-2026-12-15/shots/enter-middle-child.png)

![Alt+Enter at End on child row: splits like Enter](/home/lmt/workplace/kwanmind-reaudit3/docs/audits/outline-reaudit-final2-2026-12-15/shots/enter-alt-end-child.png)

## Regression spot-checks — PASS

- First row visible at 390x844 (y391–415) and 360x740 (y417–464), fully above the dock top (390: y690; 360: y586) — no dock cover of the first row or its actions.
- Level cue spaced with separator (`has a definition | 1`) inside the selected row at 360px.
- Extras text ("has a definition") only on the selected row; other rows carry glyphs only.
- Header map name full at 360px (3 lines, `scrollWidth == clientWidth`, no ellipsis); `docOverflow: 0` at both widths; no hint chip on coarse pointer.

![360px: first row + actions visible above dock, full header name, spaced level cue](/home/lmt/workplace/kwanmind-reaudit3/docs/audits/outline-reaudit-final2-2026-12-15/shots/M360-default.png)

![390px: first row visible, dock below, no cover](/home/lmt/workplace/kwanmind-reaudit3/docs/audits/outline-reaudit-final2-2026-12-15/shots/M390-default.png)

## Scores

- Desktop: **10/10**
- Mobile: **10/10**

**Verdict: 10/10 reached.** All three round-3 blockers pass with the corrected method; no remaining blockers. (Minor, non-blocking: on mobile the dock scrolls under following rows when the outline is scrolled — normal scroll-under, first row/actions unaffected in default state.)
