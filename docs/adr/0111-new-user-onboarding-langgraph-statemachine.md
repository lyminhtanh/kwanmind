# 0111 — New-user onboarding as a LangGraph state machine

- Status: Accepted (PO-O1..PO-O10)
- Supersedes: the first-open welcome line layer of ADR 0045/0049 (see Supersession)
- Builds on: ADR 0015 (LangGraph lazy machine pattern), ADR 0102 + ADR 0106 (Theme / Bảng phong cách), ADR 0046 (Bản đồ khởi đầu)

## Context

The app opened straight into the Bản mẫu: no flow confirmed Gam màu or Bảng phong cách for a new user, and none led to a first Bản đồ. The default Theme is `auto` following `prefers-color-scheme` (pre-paint, `src/lib/theme.ts`), so a dark-OS phone showed a new user a dark, low-contrast first screen with small text — the system default was correct, but nobody was ever asked. The two existing machines (`first-map`, `setup`) already proved the pattern: pure versioned state in localStorage + one invoke per event + services injected via `config.configurable.services` + lazy-loaded machine module, no checkpointer, no `interrupt()`.

A first-open welcome line (ADR 0045, implemented as ADR 0049 in `src/lib/welcome.ts`) existed as a real layer. Onboarding absorbs its seen-state (PO-O10) instead of stacking a second hint layer over the smart hints (ADR 0008).

## Decision

1. **State.** `OnboardingState { v, step, completed[], skipped[], themeChoice, stylesheetChoice, sampleViewed, sampleDismissed, firstMapStarted, history[] (cap 20), error, lang }` in `src/lib/guide/onboarding.ts`; `busy` is transient and never persisted. Key `kwanmind.onboarding.v1`, versioned serialize/restore. Empty storage → `step: "idle"`, all flags false, choices `null`. Restore parse-fail / unknown `v` / unknown `step` → INITIAL with `reset: true`. A step interrupted mid-apply (`firstMap`) never resumes; restore falls back to `sample` (PO-O1).
2. **Machine.** `src/lib/guide/onboarding-machine.ts`: nodes `theme → stylesheet → sample → firstMap → done` (+`failed`), routing via `addConditionalEdges(START, switch event.type)`, every node returns to `END` and stops — that stop *is* the checkpoint, no LangGraph checkpointer/`interrupt()`. Events: `START, PICK_THEME, PICK_STYLESHEET, OPEN_SAMPLE, DISMISS_SAMPLE, START_FIRST_MAP, NEXT, BACK, SKIP, CANCEL, RETRY, HELP`. `SKIP` (per step) clears that step's choice and records it in `skipped[]`; `CANCEL` ("Bỏ qua tất cả") goes to `done` with all remaining steps in `skipped[]` and never undoes choices already made. `BACK` walks `history`; at `theme` it is a no-op. Wrong-step events are no-ops returning `{}`.
3. **Applying choices (PO-O6).** The theme step calls the real `applyTheme` path (Sáng/Tối/Hệ thống → `light`/`dark`/`auto` in `kwanmind.theme`; the fourth legacy mode "Tương phản" is not offered in onboarding). The stylesheet step applies a preset through the existing `kwanmind.canvasStyles.v1` path — currently **16** built-in presets (ADR 0102's ten plus ADR 0107's six), so the machine validates against `BUILTIN_STYLESHEET_IDS` rather than a hard-coded count. Skipping a step touches no key. When an explicit Theme disagrees with the preset tone, the card shows the Glossary hint: Bảng phong cách chỉ đổi nền Bản đồ. The sample/first-map steps reuse the existing paths (Trợ lý vẽ bản đồ, Bản đồ khởi đầu ADR 0046) — no second apply path.
4. **Trigger (PO-O4).** Auto-opens only when (a) no `kwanmind.onboarding.v1` state exists, (b) the Thư viện has no Bản đồ riêng beyond the Bản mẫu, and (c) the user is in Bản đồ view (not Chế độ tập trung). A user who already has their own map never sees it, even on a fresh install.
5. **Display (PO-O5).** A thin bottom sheet on mobile, anchored bottom-left on desktop: text ≥17px, word buttons ≥48px, and an always-visible worded **Đóng** button (≥48px) in the card's top-right — never a bare ×. Touching the canvas collapses the card to a slim bar; it never covers the topbar/dock and never blocks editing a Chủ đề. Replay lives in ⋯ → Cài đặt giao diện: it deletes the key, resets to INITIAL, and reopens from `theme` without resetting the current Theme/Stylesheet and without touching "Hiện lại gợi ý".
6. **Lazy/bundle (PO-O9).** `onboarding-machine.ts` is dynamic-imported only when the first event runs; a `done` user loads neither the machine nor the card UI. All state stays in device localStorage — nothing is sent to a server and no onboarding key enters an exported File bản đồ.
7. **Versioning (PO-O8).** Bump `v` when steps/guards change; wording-only changes do not bump. A user `done` at an older version is not shown the whole flow again (the "show only new steps" diff is parked until a real v2 exists).

## Error edges

A service `save`/`apply` failure or timeout moves the machine to `failed{error}` (`error` is a narrow code: `save` | `apply`, never a raw message); `RETRY` returns to the step that failed. Missing services → `failed`. An error never auto-advances to the next step.

## Supersession

The welcome line of ADR 0045 (implemented per ADR 0049) is replaced as the onboarding layer: onboarding absorbs its `dismissed|acted` seen-state into `completed`/`skipped` on first load, and the welcome line no longer renders while onboarding is active. Smart hints (ADR 0008) are unchanged and are no longer suppressed by a welcome line. ADR 0015 and ADR 0102/0106 stand unchanged; this ADR follows them.

## Parked

P2 show-only-new-steps on version bump; P3 coachmark tour; P4 onboarding for the AI/Worker setup (that flow stays separate).

## Consequences

New users get an explicit, contrast-safe first choice instead of inheriting OS darkness silently; existing users with a seen welcome or their own map see no change. The card adds one lazy chunk loaded only for first-run users.
