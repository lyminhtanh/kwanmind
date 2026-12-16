# Re-audit 2 fix A — desktop clean mode (fix/reaudit2-a)

Verified locally on bounded dev server (port 3160, 1440×900, fresh context,
`localStorage.clear()` + reload) before and after fixes.

## Per-item verdicts

- **F1 (Cao) — REAL (sequential, not simultaneous).** Before: onboarding alone
  (`welcome:false`), after Skip-all the Welcome card appeared — two successive
  first-load overlays. Fix: Welcome remains deferred until onboarding is
  dismissed (`!obActive`) and is now also suppressed while the ⋯ menu is open
  (`!morePage`); card shrunk and corner-anchored (408px → 312px wide).
  After: `01-first-load.png` shows onboarding alone; `02-after-skip.png` shows
  the smaller corner card, itself dismissible (× / “Got it” unchanged).
- **F2 (Cao) — REAL.** Before: Welcome measured 408×345px covering right-hand
  topics. After: 312px wide, bottom-right corner anchored, scroll-capped
  height. Still overlays the corner area by design (dismissible), but no
  longer spans the map centre/right branches.
- **F3 (Trung bình) — REAL.** Before: Welcome stayed visible under the open
  ⋯ menu. After: `welcomeVisible:false` while menu open (JS `!morePage` +
  CSS `:has(.km-pop)` hides Welcome and minimap while a popover is open).
  Menu itself is already viewport-clamped (`max-width: calc(100vw - …)`,
  capped max-height with internal scroll).
- **F4 (Trung bình) — REAL.** Clean desktop ⋯ menu had no Present row (it was
  gated to ≤480px). Restored unconditionally in the clean menu per locked
  contents (Share/Export/Easy/Present/Theme/Lock/Cloud); header Present
  button kept. After menu items: Share, Export, Easy-to-read, **Present**,
  Theme, Lock editing, Cloud.
- **F5 (Trung bình) — REAL.** Present measured 44px vs siblings 48–54px.
  Added `min-height: var(--control-min)` (48px token) to `.km-presentbtn`.
  After: 48px.
- **F6 (Thấp) — REAL.** Minimap hint wrapped to 44px/2 lines. Now
  single-line ellipsis (`white-space:nowrap; overflow:hidden;
  text-overflow:ellipsis`). After: 24px/1 line.
- **F7 (Thấp) — REAL.** Library drawer head read “1 Library”. Now
  “Library — 1” (label first, count after an em dash); no new strings.

## Evidence

- Before: `before/01-first-load.png`, `before/02-after-skip.png`,
  `before/03-more-menu.png`, `before/04-library.png`
- After: `after/01-first-load.png`, `after/02-after-skip.png`,
  `after/03-more-menu.png`, `after/04-library.png`

## Gates

- `npm run lint` — 0 errors (141 pre-existing warnings).
- `npm run typecheck` — pass.
- `npm run test:unit` — 578 pass, 0 fail.
- Targeted e2e (`clean-menu-export`, `cleanmode-verify`) — 9/9 pass
  (1 timeout flake on first run, green on rerun).
