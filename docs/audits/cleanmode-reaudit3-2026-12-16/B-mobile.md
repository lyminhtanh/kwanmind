# Reaudit 3 — Task B: MOBILE (clean mode, Easy Read OFF)

- **Score: 5/10**
- Target: live `https://kwanmind.pages.dev/` (HTTP 200), viewports **390×844** and **360×740**, touch + coarse pointer, DPR 2.
- Method: the in-session browser MCP was unavailable (1011 keepalive timeout ×3), so screenshots were captured with the already-installed headless Chromium (Playwright) against the same live URL — no installs, no dev server, no code edits. Two locale passes: `en-US` (probe 1) and `vi-VN` (probe 2); `easy-read` class absent in both (clean mode default confirmed).
- Base: `origin/main` @ `4b4edbd`, branch `docs/reaudit3-mobile`; fixes under test #594–#597 / ADR 0153 (`docs/adr/0153-clean-mobile-one-row-dock-centred-edit.md`).
- Reference-app name check: **zero occurrences** in this report; the ứng dụng tham chiếu is not named.
- Glossary terms locked as in `GLOSSARY.md` (Bản đồ, Chủ đề, Ngăn chi tiết, Menu ngữ cảnh…).

## Blockers first

### B-1 · BLOCKER — “Sửa chữ” (Edit) is NOT the floatbar primary; “Thêm Chủ đề con” is

Single tap on a non-root Chủ đề (390×844, vi-VN) selects it and shows **only** the floatbar (no edit modal, no Ngăn chi tiết) — that part passes. But the black/primary pill is `＋ Thêm Chủ đề con`; `✎ Sửa chữ` is a plain grey pill next to it. The brief criterion “Sửa primary” fails at both sizes and in both locales.

![single-tap floatbar, primary is Thêm Chủ đề con](/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-390x844-vi-03-single-tap-floatbar.png)

- Screenshot: `/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-390x844-vi-03-single-tap-floatbar.png`
- Evidence: `src/components/mindmap-studio.tsx:5066` (`km-float-primary` on add-child) vs `:5069` (`km-float-edit` on Edit); `src/app/globals.css:411` gives the primary its ink fill, `:414` gives Edit only `font-weight: 700`. Measured: primary rect 126×48 px at 390, Edit 51×48 px.
- Severity: **blocker** (explicit criterion; the most common touch action is visually demoted below an add action).

### B-2 · BLOCKER — Two dock cells (Trợ lý / Hide toolbar) render as completely blank discs ≤480px

The one-row dock holds 7 cells; the last two (Map guide assistant, Hide toolbar) show **no glyph and no label** — empty grey circles. They are ≥48px targets with `aria-label`s, but a sighted user cannot discover them.

![fresh 390, two blank dock discs at right](/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-390x844-vi-01-fresh.png)

- Screenshot: `/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-390x844-vi-01-fresh.png`
- Evidence: both buttons contain **only** a label span, no icon element — `src/components/studio/Dock.tsx:252` (guide) and `:254` (collapse); the labels are then hidden: `src/app/globals.css:1447` (collapse ≤720px) and `:1453` (guide ≤480px). ADR 0153 intended “icon-only” labels, but no icon is rendered to take their place.
- Severity: **blocker** (undiscoverable primary entry points; hide/restore cycle unreachable by sight).

### B-3 · MAJOR — Long-press Menu ngữ cảnh covers the dock and clips “Xoá” below the fold

Long-press timing itself passes (see P-5), and the menu persists after a prompt release. But anchored on a visible Chủ đề at 390×844 the menu is a 238×728 px sheet (x=142, y=108, bottom=836): it **covers the dock** (dock top=760) and its last item “Trình bày từ đây” is half-clipped at the viewport bottom; “Xoá” (15th item, in DOM) is below the fold. Same at 360×740: menu bottom=732 vs dock top=656.

![long-press menu covering dock, last items clipped](/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-390x844-vi-04-longpress-released.png)

- Screenshot: `/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-390x844-vi-04-longpress-released.png`
- Evidence: `src/app/globals.css:76` (`.km-pop` max-height `100dvh - 128px`, overflow auto) and `:81` (`.km-ctxpop` max-height `100dvh - space-xl*3`) bound height by viewport, not by dock clearance; measured menu bottom 836/844 (390) and 732/740 (360) — inside the dock band (top 760 / 656).
- Severity: **major** (destructive “Xoá” requires scrolling a sheet that itself sits over the dock; dock unreachable while menu open).

### B-4 · MAJOR — Onboarding / welcome sheets are low (pass) but their primary CTAs sit below the visible fold

Position passes: at 390×844 the onboarding card is 374×253 px (exactly 30dvh), bottom=736, dock top=760; at 360×740 it is 344×222 (30dvh), bottom=632. Canvas centre (y=422 / 370) is uncovered at both sizes. **But** the visible sheet ends mid-text: “Tiếp theo / Bỏ qua bước này / Bỏ qua tất cả” are below the fold inside the scrollable card, with no visible scroll affordance beyond the cut-off last line. The welcome sheet has the same shape (its second CTA is half-clipped, see B-5 shot).

![onboarding sheet, Next/Skip CTAs below the fold](/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-390x844-vi-01-fresh.png)

- Screenshot: `/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-390x844-vi-01-fresh.png` (360×740: `/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-360x740-01-fresh-onboarding.png`)
- Evidence: `src/app/globals.css:1449`–`:1450` cap both sheets at `max-height: 30dvh; overflow-y: auto` above the dock — the cap is honoured, but step-1 content (theme choices + hint + CTAs) does not fit 30dvh at either viewport.
- Severity: **major** (first-run primary action invisible without an undiscoverable inner scroll).

### B-5 · MAJOR (first-run) — Floatbar overlaps the welcome sheet’s CTAs

On a fresh profile, after skipping onboarding the welcome sheet occupies y=483–736 (390). Tapping a Chủ đề raises the floatbar at y=690–742: it sits **on top of** the welcome sheet’s buttons (≈46 px overlap), obscuring “Draw my first map”/template CTAs. After the welcome is dismissed (×), the floatbar is clean (see P-4).

![floatbar over welcome sheet buttons](/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-390x844-04-single-tap-floatbar.png)

- Screenshot: `/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-390x844-04-single-tap-floatbar.png`
- Evidence: the welcome/onboarding yield rules cover `.km-pop` peers (`src/app/globals.css:316`, `:318`) but not `.km-floatbar`; measured floatbar y=690–742 vs welcome y=483–736 at 390×844 (586–638 vs 410–632 at 360×740).
- Severity: **major** on first run only; resolves once welcome is closed.

## Verified passes

### P-1 · One-row dock with centred zoom segment — PASS (both sizes)

Dock is a single row (all button tops equal), zoom segment centre == dock centre == viewport centre.

| Viewport | Dock rect | Rows (button tops) | Zoom seg cx | Dock cx |
|---|---|---|---|---|
| 390×844 | x14 y760 w362 h70 | [771] | 195 | 195 |
| 360×740 | x4 y656 w352 h70 | [667] | 180 | 180 |

![clean dock 390 vi](/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-390x844-vi-02-clean-dock.png)

- Screenshot: `/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-390x844-vi-02-clean-dock.png`
- Evidence: `src/app/globals.css:1442` (clean ≤720px: `flex-wrap: nowrap; justify-content: center`); rendered −/Fit/+ segment in DOM order Undo/Redo/−/Fit/+/Trợ lý/Hide. Minus B-2 (blank cells) and m-4 (3px protrusion at 360, below).
- Severity: pass; residual issues counted in B-2/m-4.

### P-2 · Centred edit modal, unaffected by canvas zoom — PASS (minor offset, m-1)

Double-tap opens the modal at viewport centre horizontally (dx=0 at both sizes); width is identical (336px) before and after zooming the canvas in ×2 via the dock (probe 1: modal 336×260 at 390 after zoom, canvas visibly enlarged behind the scrim). Buttons are large labelled pills (Xong primary, Hủy, Thêm Chủ đề con, Thêm Chủ đề cùng cấp).

![centred edit modal over zoomed canvas](/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-390x844-vi-05-doubletap-immediate.png)

- Screenshot: `/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-390x844-vi-05-doubletap-immediate.png` (zoomed-canvas variant: `/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-390x844-06-double-tap-editmodal-immediate.png`)
- Evidence: `src/app/globals.css:1460` (fixed scrim, `align-items/justify-content: center`, `height: var(--km-vvh, 100dvh)` — follows visual viewport, outside canvas transform); `src/components/mindmap-studio.tsx:4941` (scrim swallow for the opening tap).
- Severity: pass, except m-1.

### P-3 · Double-tap opens without flash-close — PASS (strong test)

The centre-most visible Chủ đề was double-tapped; the tap point (162,441 at 390) falls **inside** the modal rect (x27–363, y320–560) — on the “Xong” pill itself, the exact ghost-click hazard of ADR 0153’s addendum. Modal present immediately and unchanged after 1.2s at both sizes (identical rects: 390: 336×239 @ x27 y320; 360: 336×239 @ x12 y268).

![double-tap modal still open after 1s (360)](/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-360x740-vi-06-doubletap-after1s.png)

- Screenshot: `/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-360x740-vi-06-doubletap-after1s.png`
- Evidence: `src/components/mindmap-studio.tsx:2326`–`:2328` area suppression (`suppressUntil`), `:4941` scrim swallow; measured `hasEditModal=true` at +0.25s and +1.45s, both viewports.
- Severity: pass.

### P-4 · Floatbar above dock (clean state) + restore pill — PASS

With welcome dismissed, floatbar bottom=742 vs dock top=760 at 390 (638 vs 656 at 360): 18px clear, no overlap. Collapsing the dock leaves a centred restore pill (“Show toolbar”, 90×48) with its word label visible.

![dock collapsed, restore pill](/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-390x844-03-dock-collapsed-restore.png)

- Screenshot: `/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-390x844-03-dock-collapsed-restore.png`
- Evidence: `src/app/globals.css:628` (mobile floatbar bottom offset above one-row dock + safe-area), `:1447`–`:1448` (collapse label hidden, expand label kept inline).
- Severity: pass (first-run overlap counted separately in B-5).

### P-5 · Long-press 500ms timing + persistence — PASS (placement fails, B-3)

Touch held on a visible Chủ đề: no menu at 400ms, menu present after hold reaches ~750ms and a prompt release, and still present 500ms after release (15 items incl. “Mở Ngăn chi tiết”, “Xoá”). Probe 1’s delayed release (probe+screenshot latency before touchEnd) let the menu close — consistent with the 600ms suppression window expiring; a real-finger equivalent (holding ≳1.1s, then releasing) is untested and noted as residual risk in m-6.

![long-press menu held (probe 1, zoomed)](/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-390x844-08-longpress-menu-held.png)

- Screenshot: `/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-390x844-08-longpress-menu-held.png`
- Evidence: `src/components/mindmap-studio.tsx:2320`–`:2328` (`setTimeout(..., 500)` → `openCtxMenu`); measured `pop=false` at 400ms hold, `pop=true` after release (390: x142 y108 w238 h728; 360: x112 y108 w238 h624).
- Severity: pass on timing/persistence; placement counted in B-3.

### P-6 · ≥44px targets (chrome) + safe areas — PASS in emulation

Every dock, floatbar, modal and restore-pill button measured ≥48px in both dimensions (dock cells 48×48; floatbar pills 48 tall; modal buttons ≈60 tall; restore pill 90×48). Dock wrapper bottom padding computes to 14px; dock bottom sits 14px above the viewport edge at both sizes. Notch insets are 0 in emulation, so inset behaviour is verified by code only (below).

![modal buttons ≥48px, labelled](/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-360x740-06-double-tap-editmodal-immediate.png)

- Screenshot: `/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-360x740-06-double-tap-editmodal-immediate.png`
- Evidence: `src/app/globals.css:12` (buttons min `--control-min`), `:279` (dock wrapper `padding-bottom: calc(var(--space-xs)*3.5 + env(safe-area-inset-bottom))`), `:628` (floatbar offset includes the same env term). Canvas-internal exceptions in m-5.
- Severity: pass (emulation); on-device notch check outstanding.

## Minors

### m-1 · MINOR — Edit modal sits 18px below true centre (both sizes)

Modal centre dy=+18px at 390 and 360 (dx=0). Cause is visible in code: asymmetric scrim padding (top `space-xl*2`, bottom `space-md`) shifts the flex content box — `src/app/globals.css:1460`. Cosmetically “centred”, not exact.

![modal 18px low](/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-360x740-vi-05-doubletap-immediate.png)

- Screenshot: `/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-360x740-vi-05-doubletap-immediate.png`
- Severity: minor.

### m-2 · MINOR — Non-root floatbar wraps to two rows; Focus/Checkbox cells are icon-only

For non-root Chủ đề the floatbar is 100px tall (two rows: primary/Sửa/Chi tiết/Nhánh tập trung/Ô việc, then centred “⋯ Xem thêm”), with wide empty space; the Focus and Checkbox circles show glyphs only (labels not visible at ≤480px). Root Chủ đề shows a tidy one-row 3-button bar (probe 1). Still above the dock (P-4).

![two-row floatbar](/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-360x740-vi-03-single-tap-floatbar.png)

- Screenshot: `/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-360x740-vi-03-single-tap-floatbar.png`
- Evidence: `src/app/globals.css:448`–`:449` (≤480px nowrap/max-content) is exceeded by 6 labelled cells → wrap; measured fb height 100 (non-root) vs 52 (root).
- Severity: minor.

### m-3 · MINOR — First single-tap raises a centre-covering hint chip

First tap on a Chủ đề also surfaces the “Giữ lâu vào Chủ đề…” hint pill over the canvas centre-east, competing with the floatbar’s arrival. Dismissible (×), auto-hides per hint rules. Noted, not scored against ADR 0153.

![hint chip over canvas](/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-390x844-vi-03-single-tap-floatbar.png)

- Screenshot: `/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-390x844-vi-03-single-tap-floatbar.png`
- Severity: minor.

### m-4 · MINOR — At 360px the first dock button protrudes 3px past the pill’s left edge

Dock rect x=4 w=352, but the Undo button measures x=1 (48×48): it sticks out of the dock background on the left. Visible as a nick in the pill outline in 360 shots.

![360 dock pill edge nick](/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-360x740-vi-02-clean-dock.png)

- Screenshot: `/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-360x740-vi-02-clean-dock.png`
- Evidence: measured rects (dock x4 vs `.km-dock-undo` x1) at 360×740 only; 390×844 aligns (dock x14, undo x16).
- Severity: minor.

### m-5 · MINOR — Canvas-internal targets render <44px at fit zoom (chrome unaffected)

Collapse toggles (`.cb`) measure 13–21px rendered inside the zoom-scaled stage, and the map-name button is 35px tall visually (its hit area is extended to ~44px by a `::after` rule, `src/app/globals.css:30`–`:31`; `.cb` box is `--control-min` pre-scale, `:187`). This is inherent to fit-to-screen scaling of the sample Bản đồ, outside the ADR 0153 chrome fixes, but it means not every tappable element meets 44px on screen at default zoom.

![tiny collapse toggles at fit zoom](/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-360x740-vi-02-clean-dock.png)

- Screenshot: `/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-360x740-vi-02-clean-dock.png`
- Severity: minor (pre-existing canvas scaling; dock/floatbar/modal chrome all pass P-6).

### m-6 · MINOR / residual risk — Slow long-press release may dismiss the menu (probe 1)

With touchEnd delayed past the menu’s 600ms suppression window (probe 1: menu open after 500ms timer, release after probe+screenshot latency), the tap-through closed the menu and left only the floatbar. Prompt release keeps it (P-5). A user holding ≳1.1s before lifting may hit the same path on a real finger — needs on-device confirmation.

![menu gone after delayed release, floatbar only](/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-390x844-09-longpress-menu-released.png)

- Screenshot: `/home/lmt/workplace/kwanmind-reaudit3-b2/docs/audits/cleanmode-reaudit3-2026-12-16/shots-B/B-390x844-09-longpress-menu-released.png`
- Evidence: `src/components/mindmap-studio.tsx:2326` (`suppressUntil = now + 600` at menu open); probe 1 vs probe 2 release timing.
- Severity: minor, unverified on hardware.

## Measurement appendix (both viewports, both locales consistent)

| Check | 390×844 | 360×740 | Verdict |
|---|---|---|---|
| Dock rows | 1 (tops [771]) | 1 (tops [667]) | PASS |
| Zoom seg centre vs viewport centre | 195 = 195 | 180 = 180 | PASS |
| Guide/Hide cells | blank discs | blank discs | **B-2** |
| Onboarding sheet | 253px = 30dvh, centre clear | 222px = 30dvh, centre clear | position PASS; CTA **B-4** |
| Floatbar (clean) | bottom 742, dock top 760 | bottom 638, dock top 656 | PASS |
| Floatbar (welcome up) | overlaps 46px | overlaps 46px | **B-5** |
| Floatbar primary | Thêm Chủ đề con | Thêm Chủ đề con | **B-1** |
| Modal centre | dx 0, dy +18 | dx 0, dy +18 | PASS / m-1 |
| Double-tap flash-close | still open +1.45s | still open +1.45s | PASS |
| Long-press 400ms / release | no pop / pop persists | no pop / pop persists | PASS timing; placement **B-3** |
| Chrome targets | all ≥48px | all ≥48px | PASS |
| Safe-area inset | 0 (emulation), code carries env() | 0 (emulation) | code-only |

## Uncertainty

- Safe-area insets are 0 in headless emulation; notch/home-indicator behaviour is code-verified only (`globals.css:279`, `:628`).
- Browser MCP was down; captures used existing headless Chromium via Playwright against the live site (same viewports/touch). Gesture timing (400/750ms holds, 300ms double-tap gap) was synthesised via CDP touch events, not a physical finger.
- “Xoá” reachability inside the long-press menu was verified in DOM (15 items) but not by scrolling the clipped menu.
- Sample-map fit-zoom node sizes (m-5) depend on the bundled starter Bản đồ; user maps may differ.
