# Pomodoro (Hẹn giờ tập trung) as a lazy miniapp popup, not a Settings feature

Status: Accepted (PO session 2026-12-11; design-only, no product code in this PR).

## Context

Kwanmind already ships Hẹn giờ tập trung as the ADR 0027 pilot lazy package:
`src/lib/features/registry.ts` lists it with a dynamic `import()` loader
(chunk `feature-pomodoro`, storage `kwanmind.pomodoro.v1`), the panel is
`position: fixed` top-right (bottom sheet on narrow screens) in
`src/app/globals.css`, the enable toggle sits in the Ngăn chi tiết study
toggles (`studyToggles` in `mindmap-studio.tsx`, next to read-aloud and due
reminders), and finishing a work phase never ticks a Chủ đề's checkbox by
itself (GLOSSARY: **Hẹn giờ tập trung** / **Phiên tập trung**). This ADR
locks that shape as an explicit PO decision, modelling it on KwanTalk's
Pomodoro miniapp (lyminhtanh/kwantalk ADR 0042 "Pomodoro as the second
feature package", amended 2026-12-10) and recording where Kwanmind
deliberately differs from KwanTalk.

## Decision

1. **Lazy miniapp, loaded only on first enable.** Pomodoro is a miniapp in
   the ADR 0027 sense: nothing of it loads when the app opens. The chunk
   `feature-pomodoro` is fetched only when the person enables it for the
   first time (registry `loader()` runs then, never at startup), exactly
   like the other registry packages. Off by default; no palette command, no
   chip, no chunk request while off.
2. **A separate on/off toggle.** Enabling/disabling is its own control,
   `studyToggles` entry `pomodoro` in the Ngăn chi tiết, pressed state =
   `enabledFeatures.has("pomodoro")`, calling `toggleFeature`. Turning it
   off disposes the controller, closes the panel and chip, loads nothing,
   and deletes no stored data (settings/sessions survive, as in KwanTalk).
3. **Popup outside the canvas.** When on, the timer appears as a floating
   popup (`role="dialog"`, `position: fixed`, top-right on wide screens,
   bottom sheet under the narrow breakpoint), never as a panel inside the
   canvas and never inserted into Bản đồ content. Closing the popup keeps
   the chip (remaining `mm:ss`) as the re-entry point; starting a session
   binds the Chủ đề selected at start (text snapshot), and does not
   live-track selection changes mid-session.
4. **Not in Setting/Cài đặt.** Pomodoro has no Settings entry and Settings
   is not its container: the toggle lives with the other study toggles in
   the Ngăn chi tiết, the configuration (work/break minutes, sound,
   vibrate) lives inside the popup itself, and no Settings surface may
   host it. This is a deliberate divergence from KwanTalk (see below).
5. **Existing timer behaviour is kept as-is.** Everything the shipped
   package already does stays: start / tạm dừng / tiếp tục / đặt lại from
   the popup; chuông khi hết giờ and rung khi hết giờ toggles inside the
   popup; work phase expiry records a Phiên tập trung for the bound Chủ đề
   (device-local, never written into the File bản đồ) and notifies, but
   **never ticks the Chủ đề's checkbox by itself** — only the explicit
   "Đánh dấu đã xong cho Chủ đề này" button calls `map.writeDone` through
   the normal commit path; the popup shows the per-Chủ đề completed-session
   count; "Xoá dữ liệu hẹn giờ" is a two-step confirm that clears settings
   and sessions on this device only. Phases advance by wall clock
   (`endsAt`), so a sleep/throttled tab lands in the right phase and
   records a finished session exactly once.

## Divergence from KwanTalk (recorded, deliberate)

- **Settings entry:** KwanTalk ADR 0042 PO-O5 deliberately puts one
  always-visible Pomodoro toggle **in Settings** (the single documented
  exception to its ADR 0037), because a feature nobody can discover can
  never be enabled. Kwanmind does not follow that: its toggle is the
  Ngăn chi tiết study toggle, always visible next to the selected Chủ đề
  where a focus session is started anyway. Points (2) and (4) therefore
  describe Kwanmind, not KwanTalk; if discoverability testing shows the
  study toggle is missed, the fix is a more visible study toggle, not
  moving Pomodoro into Settings.
- **Persistence of a running session:** KwanTalk's 2026-12-10 amendment
  persists the running snapshot (phase/`endsAt`/paused) so reopening the
  app restores the exact phase. Kwanmind's shipped package keeps its
  current behaviour under this ADR; adopting KwanTalk's restore-exact-phase
  persistence is a possible follow-up implementation decision, not decided
  here (see Open questions).
- Everything else matches KwanTalk's model: lazy chunk only while enabled,
  single namespaced storage key, chip re-entry, explicit mark-done only,
  expiry never auto-completes.

## Consequences

- No product code changes in this ADR's PR. Implementation sessions that
  later touch the package must keep: no chunk while off, toggle only in
  study toggles, popup/chip outside the canvas, no Settings surface.
- Removing the feature remains deleting `src/features/pomodoro/` plus its
  one registry line (ADR 0027).

## Open questions for the owner (not decided here)

- Adopt KwanTalk-style persistence of the running timer across app
  restarts (restore exact phase, catch up past `endsAt`), or keep the
  current Kwanmind behaviour?
- Should the chip be visible before any session exists (entry point), as
  KwanTalk's `pomodoro-open` chip is, or only while running?
