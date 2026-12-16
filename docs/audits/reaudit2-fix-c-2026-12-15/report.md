# Reaudit2 fix C (detail surfaces) — verdicts

Base `origin/main`, branch `fix/reaudit2-c`. Verified locally on
`dev-bounded.sh` port 3162 (2G, stopped after), fresh context, Pixel 7
coarse asserted in-page (`matchMedia("(pointer: coarse)") === true`).

## 1. Cao — Mobile Theme picker overflow / overlap / Escape

Before (origin/main): the modal already measured 412px at Pixel 7 with
chips wrapping (119px each) and the ⋯ menu already closed on Theme
(`closeMore()`), Escape already closed via the dialog handler — the
450px overflow from the audit did not reproduce on current main.
Hardened anyway so it cannot regress: modal width is now explicitly
`min(520px, calc(100vw - 16px))` with `overflow-x: hidden`, seg/preset
buttons `max-width: 100%` (full Auto label remains in `title`), and
Escape now closes via a window-capture listener even if focus leaves
the dialog.

![Theme picker on Pixel 7 after fix](after-mobile-theme-pixel7.png)

![Theme picker opened from ⋯ with the overflow menu closed](after-mobile-theme-via-more.png)

Verdict: fixed/hardened. E2E `reaudit2-fix-c` asserts modal right edge
≤ viewport, no horizontal overflow in modal or seg row, ⋯ hidden after
choosing Theme, Escape hides the picker.

## 2. Cao — Find “Phở” reported 0 matches

Reproduced locally under EN UI: `0 matches in 0 topics`.
Root cause is **not** diacritic folding (`foldForSearch("Phở") = "pho"`
works and is unit-tested). The sample map's leaves are VI-only
(`text: { vi: "Phở" }`, en stripped per ADR 0103), and find/replace
only scanned the chosen UI language (EN), so every visible VI leaf was
skipped — even though the map displays it.

Fix (pure layer, `src/lib/outline-search.ts`): a topic that has the
chosen language still participates only in it (single-language replace
contract preserved); a topic lacking the chosen language now
participates in the languages it does have, first match wins, for
count, list-matches and apply alike. Note the pre-existing PO-FR rule
still applies: replacing “Phở” with an empty replacement is skipped
( would trim the name to empty), so the count line shows the other
folded match; with a replacement both topics match (2 matches in
2 topics locally).

![Find Phở under EN after fix](after-find-pho-en.png)

Verdict: fixed. New unit tests in `outline-search.test.mjs` /
`mindmap.test.mjs` (one existing expectation updated to the new
fallback), plus e2e: EN Find “Phở” → matches found, Next jump selects
without opening the detail sheet (`.km-rail` hidden).

## 3. TB — “Thêm → Chủ đề” path & context-menu items

Discoverability verified, no new entries added:

- Thêm (⋯ More) → **Chủ đề/Theme** entry exists, labelled, in clean
  mode (`more-clean-theme`); choosing it closes ⋯ first. The header
  theme button is visible on desktop; on mobile the ⋯ entry is the
  path (header button hidden ≤480px). The auditor's “Add child” path
  creates a child topic — it is not, and per locked contents should
  not be, a theme-picker entry.
- Per-node Theme in the context menu is **not a locked decision** —
  not added (noted, per brief).
- “Trình bày cơ bản”: the context menu already carries Present this
  branch / Present from here, and the ⋯ menu carries Present on
  ≤480px (header carries it ≥721px). No duplicate added.

Verdict: entries already present and labelled; no code change needed
for this item.

## Gates

- `npm run lint` — 0 errors (141 pre-existing warnings).
- `npm run typecheck` — green.
- `npm run test:unit` — 579 pass.
- Targeted e2e: `e2e/reaudit2-fix-c.spec.ts` (2 passed) +
  `e2e/cleanfix-c.spec.ts` (passed in the same run).
- Forbidden-pattern scan of the diff: zero hits.
