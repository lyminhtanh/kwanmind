# B — Mobile Dàn ý (Outline) audit — 390×844 & 360×740

- Date: 2026-12-15. Scope: mobile Outline after PO-O1..O11.
- Method: Playwright (Chromium, touch, DSF 2) at 390×844 and 360×740.
  Local bounded server could not start: worktree `/home/lmt/workplace/kwanmind-audit`
  has no `node_modules` (`dev-bounded.sh` → `next` not found). Fallback live URL:
  `https://kwanmind.pages.dev` (recorded per brief). Sample map: "Vietnam Through Its Three Regions".
- **Score: 6.5 / 10**

## 1. [Blocker] Toolbar panel buries the first outline rows; bottom dock covers row actions — 390×844

The filter/colour/export panel takes >50% of the viewport before the first row.
The selected root row's "Drag to reorder / Edit topic" line is cut by the bottom dock.

![Outline 390x844](02-outline-390x844.png)

## 2. [Blocker] Same burial worse at 360×740 — first row below fold, "Selected:" line clipped by dock

![Outline 360x740](02-outline-360x740.png)

## 3. Fold works and button is ≥48px, but folded state still hidden under dock

"Expand" pill measures ~106×48px — pass. But the row it controls is half-covered.

![Folded 390x844](04-folded-390x844.png)

## 4. Edit opens inline at 16px (pass), text clipped horizontally in the row

Visible title/definition inputs are 16px (no iOS zoom risk). However the selected
title text is clipped ("…n Through Its Three Regions") with no visible caret context.

![Edit 390x844](05-edit-390x844.png)

## 5. No thumbnail rows in Outline rows

Rows show colour dot + text only; 0 `img`/`canvas` elements in the outline.
Colour identity is dot-only (no thumbnail/preview strip). Acceptable if intentional;
blocks 10/10 if thumbnails were expected in rows.

## 6. Tap targets — mostly pass, one exception class

Measured (both widths): header icons 48×48, Map/Outline 48h, Collapse/Expand ~106×48,
Edit topic ~112×48, Add child ~152×48, filter pills 48h — all ≥48px height. ✓
Exception: native checkboxes ("Include definitions/colour labels") render ~20px boxes;
the label row is the effective target but the box itself is small and the two
checkbox+label pairs sit tight on one line (390) / wrap awkwardly (360).

![Outline 390x844 tap targets](02-outline-390x844.png)

## 7. No horizontal overflow — pass at both widths

390×844: `scrollWidth == clientWidth == 390`. 360×740: `360 == 360`. ✓
Title in header truncates with ellipsis at both widths (by design, but loses map name).

![Outline 360x740 no overflow](02-outline-360x740.png)

## 8. Input font sizes

Visible inputs: search 16px, title 16px, definition 16px ✓.
Hidden toggle inputs measure 13px and 15px — not user-typed, low risk, but inconsistent.

![Edit inputs](05-edit-390x844.png)

## 9. Mobile-irrelevant help text

"Enter/F2: edit · ↑↓: move · Shift+↑↓: select multiple rows" is keyboard help shown on touch devices, wasting vertical space above the rows.

![Outline 390x844 help text](02-outline-390x844.png)

## Blockers to 10/10

1. Collapse/move the filter+colour+export panel (e.g. into "⋯" or a collapsible sheet) so the first outline row is visible without scrolling at 360×740.
2. Clear the bottom dock from outline rows (content padding / dock auto-hide in Outline) so "Edit topic" / drag handle are never covered.
3. Hide keyboard-shortcut help on touch/coarse pointers.
4. Enlarge checkbox hit boxes to ≥48px (custom checkbox or full-row label target with spacing).
5. Decide thumbnails: either add row thumbnails or explicitly confirm dot-only colour is the intended mobile design.
6. Fix clipped selected-title text during inline edit (scroll caret into view / wrap).
7. Header title: show full map name (wrap or smaller priority over Map/Outline pills) at 360px.
