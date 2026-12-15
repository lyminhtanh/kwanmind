# Clean-mode re-verification — 2026-12-15

Rigorous re-check of the reaudit claims (`cleanmode-reaudit-2026-12-15`) under a
**correct coarse-pointer emulation**: Playwright `devices["Pixel 7"]`
(hasTouch + isMobile), with an in-page assertion
`matchMedia("(pointer: coarse)").matches === true` gating every touch claim.
Device: Pixel 7 descriptor, 412×839, locale vi-VN. Screenshots + `probe.json`
measurements in this folder.

## Per-item verdicts

### 1. Touch edit — reaudit mostly artifact, double-tap real (fixed)
- Labelled edit button: **reaudit artifact.** With coarse pointer, tapping a
  node shows `.km-float-edit` labelled "Sửa Chủ đề" (text "✎Sửa chữ", 51×48px)
  — `02-floatbar.png`.
- Floatbar → modal: **reaudit artifact.** Tapping Sửa opens the centred
  `.km-editmodal` portal; textarea computed font-size **21px** (not 14px);
  rect {x:38, y:48, w:336, h:260} fully inside the 412×839 viewport.
- Double-tap: **real defect, fixed.** Two taps on the same node produced no
  modal (floatbar only). Cause: the touch double-tap window was 400ms **and**
  required the second tap within 28px of the first — but at overview zoom the
  first tap recentres/zooms the canvas, so the same node moves far from the
  first tap point. Fix (`src/components/mindmap-studio.tsx` onNodePointerDown):
  same-node second tap within 800ms opens the editor; the distance check is
  dropped (the handler firing on that node element is the position proof).
  Post-fix probe: `doubleTap: {modal: true, inline: false}` —
  `04-doubletap.png` shows the centred modal. New e2e covers it.

### 2. First-load overlays — Welcome stacking artifact; hint chip real (fixed)
- Fresh profile: onboarding card only. `.km-welcome` absent (already gated on
  `!obActive`), no `[data-hint-id]` present at first load, onboarding bottom
  edge 575 vs dock top 699 — no overlap (`01-fresh.png`).
- Real residue: `HintBanner` received `activeHint` unfiltered, so a learned
  hint could render **while onboarding was open**, and `.km-smartchip` used
  `--km-toast-clear` (~100px) which sits **inside** the two-row mobile dock
  (dock occupies the bottom ~140px). Fixes: pass `activeHint={obActive ? null
  : activeHint}`; at ≤720px the smartchip bottom becomes
  `calc(var(--km-toast-clear) + var(--km-dock-clear))`, above the dock.
- E2E `fresh profile` test asserts welcome + hint count 0 under onboarding.

### 3. Search in clean — reaudit artifact (no code defect)
- Entry: Ctrl/⌘+F opens the centred Tìm và thay thế panel (also the More-menu
  item). Fill "the" → 3 matches; Next jumps to topic 11, selected
  (`.km-node.auto.sel`) and centred (rect centre x=206 = viewport centre/2).
- Detail sheet: **does not open** — `goToSearchResult` already calls
  `closeRail()` (ADR 0146). The closed rail is parked fully below the
  viewport (y=877 > vh=839, translateY 525px); Playwright's `:visible`
  counts off-canvas elements, which is how a false "sheet opens" reading
  arises. E2E asserts the off-screen rect + centred selection.

### 4. Stray icon beside ⋯ in clean topbar — real (fixed)
- Cloud/lock buttons were already gated `!cleanMode`. The single stray glyph
  beside ⋯ was the **header save-state** span (`✓` + "Đã lưu …",
  `.km-header-save`, `data-testid="header-save-state"`), rendered in both
  modes. Clean topbar now has only Thư viện / map name / ⋯ (probe
  `cleanTop`); the save-state cluster is gated `!cleanMode`. Easy Read
  unchanged. E2E asserts `.km-header-save`, `.km-cloudbtn`, `.km-lockbtn`
  counts are 0 in clean.

## Evidence
- `01-fresh.png` — fresh profile, onboarding alone over the dock.
- `02-floatbar.png` — labelled Sửa button on the floatbar.
- `03-modal-float.png` — centred edit modal via Sửa (21px textarea).
- `04-doubletap.png` — centred edit modal via double-tap (post-fix).
- `05-search.png` — Find panel in clean mode.
- `probe.json` — measured rects/labels for all of the above.

## Tests
- New `e2e/cleanmode-verify.spec.ts` (4 tests, Pixel 7 descriptor): coarse
  double-tap modal + font/viewport, fresh-profile overlay exclusion, find
  jump without sheet, clean topbar icon absence. 4/4 pass locally.
- Gates: lint 0 errors (warnings pre-existing), typecheck pass,
  test:unit 552/552 pass.
