# Dàn ý re-audit (round 2) — 2026-12-15

- Source: local bounded server `http://127.0.0.1:3135` (worktree `/home/lmt/workplace/kwanmind-reaudit`, HEAD includes merge #560 + mobile fix #561; `npm install` run first — `node_modules` was missing). Not live.
- Prior reports verified item-by-item: A-desktop (6.5/10) and B-mobile (6.5/10).
- **Desktop: 8.5/10. Mobile: 7.5/10.** (Target 10 — remaining blockers listed at end.)

## Desktop 1440×900

### D1. Level cue beside rows — FIXED, but glued to the extras label
Prior A#2 asked for a visual level number (e.g. 1.1.2) instead of indent-only. Numbers now appear on every row (DOM: `1.1, 1.1.1, 1.1.1.1, 1.1.2, …`). Remaining nit: the number is typeset with no separator directly after the extras text — "has a definition1.1.1" reads as one token.

![Desktop default outline with small level numbers beside rows](/docs/audits/outline-reaudit-2026-12-15/shots/D1-default.png)

### D2. Definitions toggle state — FIXED
Prior A#3: toggle looked identical on/off. Now the button reads "Show definitions in Outline · Off" (grey) vs "· On" (solid dark-green with white bold text), and `aria-pressed` flips false→true. Definition preview lines appear under rows when on.

![Definitions toggle On, solid green with On label](/docs/audits/outline-reaudit-2026-12-15/shots/D2-definitions-on.png)

### D3. Editing cell distinct from selected row — FIXED
Prior A#4/A-blocker 2. Clicking "Edit topic" opens a bordered, rounded input (553×48) with the text selected, plus "Add child topic / Done / Cancel" buttons — clearly different from the selected-row highlight. Inline hint under the toolbar is now a single consistent "Enter/F2: edit …" line at top.

![Editing cell with bordered input and Done/Cancel distinct from selection](/docs/audits/outline-reaudit-2026-12-15/shots/D3-editing.png)

### D4. PDF export bar — FIXED
Prior A#5: export pill was grey like filters, checkboxes ~14px. Now "Export outline PDF" is a solid dark-green primary button (right-aligned, separated), and both PDF checkboxes measure 48×48px with 48px-high labels. No horizontal overflow (scrollWidth == clientWidth == 1440).

![PDF bar: dark-green Export button, 48px checkboxes](/docs/audits/outline-reaudit-2026-12-15/shots/D1-default.png)

### D5. Row overlap on long/deep rows — FIXED
Prior A#6 (high): "Chợ Bến Thành…" text overlapped the row above when scrolled. Fresh scrolled-to-bottom shot shows every deep row on its own line with clear vertical spacing; no glyphs collide.

![Deep rows at bottom: no overlapping text](/docs/audits/outline-reaudit-2026-12-15/shots/D5-scrolled-bottom.png)

### D6. Fold/expand + extras icons — FIXED, one noise issue remains
Prior A#7: ~110px "Collapse" pill broke the indent column. Now the fold control is a 48×48 circular arrow at the row head; folding shows a "+3 child topics" pill and the tree collapses cleanly. Extras now carry text ("has a definition") on rows. Remaining nit: that text appears on nearly every row (sample data all have definitions), adding visual noise — but it is legible and correct with data.

![Folded root with 48px arrow and +3 child topics pill](/docs/audits/outline-reaudit-2026-12-15/shots/D4-folded-extras.png)

## Mobile 390×844 and 360×740 (touch, DSF 2)

### M1. Tools panel no longer buries first rows — FIXED at both widths
Prior B#1/B#2: filter+colour+export panel took >50% viewport. Now collapsed behind a single "Filter and export outline PDF" pill; the first (root) row and its actions are visible without scrolling at 390 and 360.

![390px: collapsed tools, first row visible above dock](/docs/audits/outline-reaudit-2026-12-15/shots/M390-1-default.png)

![360px: first row visible, tools collapsed](/docs/audits/outline-reaudit-2026-12-15/shots/M360-1-default.png)

### M2. Bottom dock clearance — FIXED for the first row
The dock no longer covers the selected row's "Edit topic / Go to Map / Add child topic" actions (all visible at 390 and 360). Deeper rows still pass under the dock as you scroll (normal), but the prior "Selected line clipped by dock" is gone.

![360px first row actions fully above the dock](/docs/audits/outline-reaudit-2026-12-15/shots/M360-1-default.png)

### M3. Checkboxes ≥48px — FIXED
Measured after expanding the tools panel: both PDF checkboxes are 48×48px boxes with 48px-high labels, stacked vertically with spacing (no more tight one-line/wrap awkwardness).

![Tools open: 48px checkboxes, stacked](/docs/audits/outline-reaudit-2026-12-15/shots/M390-3-tools-open.png)

### M4. Touch-irrelevant keyboard hint — STILL BROKEN (blocker)
Prior B#9 and fix #561 claimed touch hints hidden. The inline hint line is hidden on touch (height 0 ✓), BUT a large black hint bubble ("Enter/F2: edit · ↑↓: move · Shift+↑↓: select multiple rows…") still overlays the middle of the screen, covering rows, the dock and (when tools are open) the Export button, until manually dismissed with ×. On desktop the same bubble covers rows at the bottom. This is the single biggest remaining mobile defect.

![Mobile hint bubble covering rows and dock](/docs/audits/outline-reaudit-2026-12-15/shots/M390-1-default.png)

![Bubble still covering Export button with tools open](/docs/audits/outline-reaudit-2026-12-15/shots/M390-3-tools-open.png)

### M5. Inline edit at 16px, clearly bordered — FIXED
Editing shows a bordered input with selected text at 16px (no iOS zoom), plus Add child/Done/Cancel. Prior clipped-title issue gone (full title visible/selected).

![Mobile editing: bordered 16px input, full title visible](/docs/audits/outline-reaudit-2026-12-15/shots/M390-4-editing.png)

### M6. No horizontal overflow; header title still truncates — overflow PASS, title unchanged
scrollWidth == clientWidth at 390 and 360 ✓. Header map name still truncates ("Vietnam Through Its…") — prior B#7, not addressed.

![360px: no overflow, truncated header title](/docs/audits/outline-reaudit-2026-12-15/shots/M360-1-default.png)

### M7. Level/extras text clips at right edge on mobile — NEW/REMAINING nit
On mobile the "has a definition1.1" extras+level text runs off the right edge ("has a definatio…") on indented rows — the level cue that desktop fixed is not usable on narrow rows.

![Mobile indented row: extras/level text clipped at right edge](/docs/audits/outline-reaudit-2026-12-15/shots/M390-4-editing.png)

## Scores

- Desktop: **8.5/10**
- Mobile: **7.5/10**

## Remaining blockers to 10/10 (exact)

1. **Hint bubble on touch (mobile blocker, also present on desktop bottom):** keyboard-only help ("Enter/F2… Shift+↑↓…") renders as a large dismiss-only black bubble covering rows/dock/Export on coarse pointers. Hide it entirely on `(pointer: coarse)`; on desktop it must not cover rows (auto-expire or place in-flow).
2. **Level cue legibility:** add a separator/spacing so "has a definition · 1.1.1" does not read as one word (desktop), and wrap/clip the extras+level cluster inside the row on mobile instead of running off-edge.
3. **Extras-label noise:** "has a definition" text on almost every sample row clutters the tree; consider icon + screen-reader text only, text shown on selection/hover (desktop) — or accept as sample-data artifact.
4. **Mobile header title truncation** at 360px (prior B#7, still open): full map name not visible without tapping.
5. URL/sample note (not a product defect): screenshots were taken with the EN dictionary (browser default locale en-US); VI strings exist in code (`Bật/Tắt` present in `strings.ts`) but were not the rendered locale.

## Method / evidence
Local bounded server only; no code edits. DOM measurements: desktop checkboxes 48×48, fold button 48×48, toggle text On/Off + aria-pressed flips, level-number nodes present, scrollWidth==clientWidth (1440/390/360); mobile inputs 16px, checkboxes 48×48.
