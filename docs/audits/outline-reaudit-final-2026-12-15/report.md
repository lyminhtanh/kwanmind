# Dàn ý final re-audit (round 3) — 2026-12-15

- Source: local bounded server `http://127.0.0.1:3137` (worktree `/home/lmt/workplace/kwanmind-reaudit2`, current origin/main incl. the desktop, mobile, spec-test and reaudit-r3 fix PRs). `npm install` run first.
- Prior reports: `docs/audits/outline-compare-2026-12-15/` (A/B/C) and `docs/audits/outline-reaudit-2026-12-15/report.md`; R3 fix report `docs/audits/outline-fix-r3-2026-12-15/report.md`.
- **Desktop: 8.5/10. Mobile: 9.5/10.** 10/10 not reached — remaining blockers at end.

## Desktop 1440x900

### A level cue — PASS
Level numbers on every row (`1`, `1.1`, `1.1.1`, …) with a 1px left token border separating them from the extras/topic text (DOM: border-left 1px on level nodes; `rowsOverflow: 0`).

![Desktop default: separated level numbers, full extras text only on selected row](/home/lmt/workplace/kwanmind-reaudit2/docs/audits/outline-reaudit-final-2026-12-15/shots/D1-default.png)

### A toggle state — PASS
Button reads "Show definitions in Outline · Off" (`aria-pressed=false`) and flips to "· On" on click; definition lines then appear under rows. Default is OFF.

![Definitions on: toggle state and definition lines](/home/lmt/workplace/kwanmind-reaudit2/docs/audits/outline-reaudit-final-2026-12-15/shots/D2-definitions-on.png)

### A/R3 edit cell — PASS (cell); Enter-split spot-check FAIL (see blockers)
Editing shows a bordered input with the full title selected plus Add child/Done/Cancel, clearly distinct from the selected-row highlight.

![Editing cell with bordered input](/home/lmt/workplace/kwanmind-reaudit2/docs/audits/outline-reaudit-final-2026-12-15/shots/D3-editing.png)

### A PDF bar — PASS
"Export outline PDF" is a solid dark-green primary button; all checkboxes measure 48x48px; no horizontal overflow (docOverflow 0).

![Desktop default with PDF bar](/home/lmt/workplace/kwanmind-reaudit2/docs/audits/outline-reaudit-final-2026-12-15/shots/D1-default.png)

### A overlap — PASS
Scrolled to the bottom, deep rows each sit on their own line with no glyph collisions.

![Scrolled to bottom: no overlapping text](/home/lmt/workplace/kwanmind-reaudit2/docs/audits/outline-reaudit-final-2026-12-15/shots/D5-scrolled-bottom.png)

### A fold/extras + R3 extras clutter — PASS
Fold control is a circular arrow at the row head; folding the root collapses to 1 row. Exactly one extras text label exists in the DOM (the selected row); other rows show glyph only.

![Folded root](/home/lmt/workplace/kwanmind-reaudit2/docs/audits/outline-reaudit-final-2026-12-15/shots/D4-folded.png)

### R3 hint bubble (desktop) — FAIL
On coarse pointers the bubble is gone (see Mobile), but on this fine-pointer desktop capture the black keyboard-hint pill still floats as a fixed overlay over the outline panel (dismiss-only, bottom centre), i.e. it has not become in-flow/reserved-space on desktop.

![Desktop: black hint pill still floating over the panel](/home/lmt/workplace/kwanmind-reaudit2/docs/audits/outline-reaudit-final-2026-12-15/shots/D1-default.png)

### NEW: oversized done-check icons — FAIL
With definitions ON, done rows (e.g. Pho, Vinh Ha Long deep rows) render a huge black square check glyph (~40px) that dwarfs the row text. Absent with definitions off / scrolled view.

![Definitions on: oversized black check squares on done rows](/home/lmt/workplace/kwanmind-reaudit2/docs/audits/outline-reaudit-final-2026-12-15/shots/D2-definitions-on.png)

## Mobile 390x844 and 360x740 (touch emulation, coarse pointer verified true)

### B buried first row — PASS
Tools are collapsed behind one pill by default; the root row and its Edit/Go to Map/Add child actions are visible without scrolling at both widths.

![390px default: first row visible, tools collapsed](/home/lmt/workplace/kwanmind-reaudit2/docs/audits/outline-reaudit-final-2026-12-15/shots/M390-1-default.png)

![360px default: first row visible](/home/lmt/workplace/kwanmind-reaudit2/docs/audits/outline-reaudit-final-2026-12-15/shots/M360-1-default.png)

### B dock cover — PASS (first row, default state)
No hint bubble and no dock coverage of the selected row's actions at 390 or 360 in the default state. (With the tools panel expanded, the dock still overlays the row below the fold area — normal scroll-under behaviour, counted as a minor nit, hence 9.5 not 10.)

![360px: selected row actions fully above dock](/home/lmt/workplace/kwanmind-reaudit2/docs/audits/outline-reaudit-final-2026-12-15/shots/M360-1-default.png)

### B/R3 touch hint — PASS
DOM on coarse pointer: no visible smartchip/hint elements at 390 and 360; no bubble over rows, dock or Export in any mobile shot.

![390px tools open: no hint bubble over Export](/home/lmt/workplace/kwanmind-reaudit2/docs/audits/outline-reaudit-final-2026-12-15/shots/M390-3-tools-open.png)

### B checkbox size — PASS
All checkboxes measure 48x48px at both widths with stacked 48px-high labels.

![390px tools open: 48px checkboxes, dark-green Export](/home/lmt/workplace/kwanmind-reaudit2/docs/audits/outline-reaudit-final-2026-12-15/shots/M390-3-tools-open.png)

### B clipped edit text — PASS
Mobile editing shows the full title selected in a bordered input (not clipped), with Add child/Done/Cancel.

![390px editing: full title in bordered input](/home/lmt/workplace/kwanmind-reaudit2/docs/audits/outline-reaudit-final-2026-12-15/shots/M390-4-editing.png)

### B/R3 header name + level cue at 360px — PASS
Full map name visible in the header (3 lines at 360px, 2 at 390px, no ellipsis). Extras + level cluster sits inside the row with a separator (`has a definition | 1`); DOM `overflowRows: 0` and `docOverflow: 0` at both widths.

![360px: full header name, separated level cue inside row](/home/lmt/workplace/kwanmind-reaudit2/docs/audits/outline-reaudit-final-2026-12-15/shots/M360-1-default.png)

## Scores

- Desktop: **8.5/10**
- Mobile: **9.5/10**

## Remaining blockers (10/10 NOT reached)

1. **Desktop hint pill still a fixed overlay** (fine pointer): floats over the outline panel until dismissed. Mobile/coarse is fixed; desktop should be in-flow or auto-expiring.
2. **Oversized black done-check icons** on done rows when definitions are ON (desktop D2 shot): glyph renders at ~40px square, breaking row rhythm.
3. **Enter-split not reproduced live**: End+Enter inside the edit input on root and on a child row committed/closed the edit with row count unchanged (28 -> 28 both attempts). Needs a live re-check against the spec-test expectations; the automated spec tests in the merged PR were not re-run here.
4. Minor (mobile 9.5): with the tools panel expanded, the bottom dock overlays the first row until scrolled.

## Method / evidence
One bounded local server (port 3137, stopped after). Playwright Chromium: desktop 1440x900; mobile 390x844 + 360x740 with `is_mobile + has_touch`, DSF 2, `(pointer: coarse) === true` measured. DOM: desktop checkboxes 48x48, toggle Off default with `aria-pressed` flip, exactly one extras label, level nodes have 1px left border, `overflowRows: 0`, `docOverflow: 0` at all three viewports; mobile header name full text at both widths. No code edits.
