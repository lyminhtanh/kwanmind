# ADR 0078: Assistant phase 2 — guided first-enable cards for packages, coach-only for destructive flows (no chat-executed actions)

- Status: Proposed (PO pass, this ADR only; no feature code changed)
- Date: 2026-12-10
- Implements the "Phase 2" section of ADR 0074. Verified against `origin/main@39a7e0d`.

## Context (verified in code, not assumed)

ADR 0074 Phase 1 and ADR 0075 have largely landed:

- 22 bundled passages now exist (`src/lib/guide/passages.ts:13-185`), including
  trash/restore, OPML, external-AI, cloud panel, style sheets, multi-root,
  branch focus, presentation, outline, history cap, share-publish, templates,
  read-aloud, due/pomodoro, easy-read, large-map nav — the ADR 0075 list.
- Retrieval was loosened as decided: single strong term can keep a hit
  (`passages.ts:221`, `primaryTerms === 1 && score >= 3 && primaryMaxLen >= 4`),
  no-match answers render 3 nearest-topic chips (`GuidePanel.tsx:147-153`,
  `nearestGuideTitles` at `passages.ts:228-238`).
- `hủy`/`trợ giúp` are recognised at every flow step (`GuidePanel.tsx:115-145`).
- The AI setup card is already a dismissible footer with a localStorage
  "skipped" flag (`GuidePanel.tsx:255-266`, `strings.ts:181,386`
  `setupAiDismiss`); AI only rewrites retrieved passages and fails silently to
  the offline body (`GuidePanel.tsx:155-175`, `src/lib/guide/ai-guide.ts:50`).
- The package-enable wrong-panel symptom is fixed at the behaviour level:
  enabling now names the package in the toast and opens only that package's
  panel (`mindmap-studio.tsx:3783-3785`, `ports.includes("ui.openPanel")` →
  `setPanelFeatureId(manifest.id)`).
- Destructive confirms required by ADR 0073 are live in the direct UI:
  Find/Replace has a match count, a preview list and an `alertdialog` confirm
  before Replace-all (`FindReplacePanel.tsx:48-66,184,228-248`); History
  jump/clear/trim/export each confirm first (`HistoryPanel.tsx:13-20`).

What Phase 2 of ADR 0074 still lacks, verified by absence in code:

1. **No guided first-enable flow.** Enabling TTS/due/pomodoro is a cold toggle
   (`mindmap-studio.tsx:5720-5722`, TTS entry `:4812`). The assistant can
   *describe* read-aloud/due (`passages.ts` ids `read-aloud`, `due-pomodoro`)
   but offers no in-assistant enable step, no prerequisite check surfaced
   before the toggle (e.g. `speechSynthesis` availability is only checked
   silently inside the menu handler at `mindmap-studio.tsx:4812`), and no
   "thử giọng" (try the voice) first-run step. ADR 0074's table requires
   "Assistant-guided first enable" for these three packages.
2. **No assistant coach entry into the destructive flows.** Find/Replace and
   History confirms exist, but nothing in the assistant explains *before* the
   user opens those panels (Replace-all count semantics, jump-to-past dropping
   later milestones). The passages state the facts; there is no coach step
   that previews consequence and hands off to the direct panel.
3. **A working precedent already exists for acting from the assistant:**
   the Drive flow — a pure state machine in `src/lib/guide/flow/drive-flow.ts`
   (+ `drive-storage.ts`, `drive-flow.test.mjs`), a step card component
   (`GuideDriveCard.tsx:14-60`), intent matching in chat
   (`GuidePanel.tsx:143-146` `matchDriveIntent`), and injected services. It is
   the only assistant flow besides first-map that *does* something, and it
   keeps the final destructive/connect action behind an explicit card button,
   never behind chat text.

## Question

What exactly should "assistant phase 2" build, given Phase 1 + ADR 0075
content have landed and the direct-UI confirms of ADR 0073 are live?

## Decision

**Phase 2 = two guided-flow slices cloned from the Drive-flow pattern; the
assistant gains exactly one new power (guided first-enable) and explicitly
does NOT gain destructive execution from chat.**

### D1. Guided flows follow the Drive-flow anatomy, one machine per flow

Each new flow is: a pure reducer/state machine under `src/lib/guide/flow/`
with its own `*.test.mjs` (precedent `drive-flow.ts` + `drive-flow.test.mjs`),
an injected services interface (no direct `window`/`fetch` in the machine), a
step-card component mirroring `GuideDriveCard.tsx`, intent matching in
`GuidePanel.tsx` beside `matchDriveIntent` (`GuidePanel.tsx:143-146`), and
`hủy`/`trợ giúp` recognised at every step (already global,
`GuidePanel.tsx:115-145`). Each flow is ≤3 steps to the action button
(ADR 0074 consequence rule). No new persistent chrome; cards render inside the
existing GuidePanel sheet (precedent `GuidePanel.tsx:275-285`).

### D2. Slice A — guided first-enable for TTS, due reminders, pomodoro

- Trigger: user asks the assistant about read-aloud / due / pomodoro **and the
  package is not yet enabled** → the passage answer is followed by a
  first-enable card (steps: prerequisite preview → Enable button →
  done-state naming the opened panel). Direct toggles stay untouched
  (`mindmap-studio.tsx:5720-5722`).
- Prerequisites are shown *before* enabling, in plain words:
  - TTS: whether the browser has `speechSynthesis` at all and whether a
    Vietnamese voice exists — the check that today happens silently at
    `mindmap-studio.tsx:4812` moves into the flow's preview step, reusing the
    same condition, plus a "thử giọng" (speak one sample sentence) button
    before Enable.
  - Due/pomodoro: the "chỉ nhắc khi mở app" (reminds only while the app is
    open) fact and, for pomodoro, that finishing a session never ticks a task
    (both already stated in passage `due-pomodoro`, `passages.ts:164-172` —
    the card must not contradict them).
- The Enable button calls the *existing* enable path (the same
  `toggleFeature` used at `mindmap-studio.tsx:3758-3786`, injected as a
  service) — the flow never reimplements package loading. On success the
  existing behaviour applies unchanged: toast names the package and only its
  own panel opens (`mindmap-studio.tsx:3783-3785`). On failure the card shows
  the error inline (precedent `GuideDriveCard.tsx:21,36` `state.error`) and
  offers retry/close, never a dead end.
- Already-enabled packages skip the card entirely; the passage answer is the
  whole response (returning-user path stays one tap, ADR 0074 rule for
  "Both" features).

### D3. Slice B — destructive flows stay direct; assistant becomes coach only

Find/Replace Replace-all and History jump/clear/trim/export **do not move
into the assistant and are never executed from chat text** (ADR 0074 rule 4;
ADR 0073 keeps confirm in the direct panel — live at
`FindReplacePanel.tsx:237-248` and `HistoryPanel.tsx:13-20`). Phase 2 adds
only a coach entry: when a question matches the replace/history passages
and the relevant panel has not been opened this session, the answer ends
with one chip/button — "Mở Tìm và Thay thế" / "Mở Lịch sử" — that closes the
guide and opens the direct panel, where the existing count/preview/confirm
machinery takes over. Previewing the Replace-all count *inside* the
assistant is explicitly out: the count depends on live session state
(`FindReplacePanel.tsx:48-53`) and duplicating it in chat would create a
second, drifting implementation of consequence preview.

### D4. Entry points reuse the seed mechanism, no new navigation

Coach/first-enable entries open GuidePanel pre-seeded with the topic via the
existing `seedQuery` path (`GuidePanel.tsx:177-183`), the same mechanism the
three Phase-1 dead-end links use. No new header/dock buttons (ADR 0074 mobile
rule 5 stands).

### D5. Offline-first and no-content-leaves-device stand unchanged

Both slices work with no AI configured: triggers are intent/passage matches,
not model calls, and the AI lane still only rewrites retrieved passages
(`GuidePanel.tsx:155-175`). No Bản đồ content leaves the device (ADR
0014/0017); the first-enable flows send nothing anywhere — enabling is a
local package toggle. Embeddings/network indexes remain rejected (ADR 0075
decision 5).

### D6. Tests land with each slice

- Flow machines: `flow/<name>.test.mjs` in the `drive-flow.test.mjs` style —
  every step transition, cancel/help at each step, service-failure path.
- Passages: any new/changed wording ships with canonical-question tests in
  both languages (`passages.test.mjs` precedent), and strings go through
  `strings.ts` VI+EN keys (precedent `strings.ts:181,386`) — no hardcoded UI
  text in cards (precedent `GuideDriveCard.tsx` takes `t`).

## Implementation order (each slice its own PR)

1. **Slice A1 — TTS first-enable card** (smallest: one prerequisite check
   already exists at `mindmap-studio.tsx:4812`, one sample-speak step).
2. **Slice A2 — due + pomodoro first-enable cards** (same machine shape,
   prerequisite copy from passage `due-pomodoro`).
3. **Slice B — coach chips** from replace/history passages to the direct
   panels (seed/open plumbing only; no flow machine).

Exit criteria for phase 2: a first-time user can enable TTS/due/pomodoro
entirely from inside the assistant with prerequisites explained before the
tap; no destructive action is reachable from chat text; every new flow has
machine tests; direct entries are byte-for-byte unchanged in behaviour.

## Consequences

- Positive: the last ADR 0074 Phase-2 gap closes with a pattern the codebase
  already trusts (Drive flow); destructive safety stays single-sourced in the
  direct panels; power-user paths untouched.
- Negative/risks: GuidePanel gains two more card types — mitigated by the
  ≤3-step rule and by reusing `km-stepcard` styling; the enable service
  injection touches `mindmap-studio.tsx` wiring (one service prop, no
  behaviour change to `toggleFeature` itself).
- Non-goals: no chat-executed destructive actions; no in-assistant
  Find/Replace or History previews; no LLM requirement; no changes to ADR
  0014/0015/0017 scope rules; ADR 0074 Phases 3–4 unchanged.

## Alternatives considered

- **Execute destructive actions from assistant cards (confirm-in-chat):**
  rejected — splits the single confirm implementation (ADR 0073) into two
  surfaces that can drift, and chat text is the wrong place for an
  irreversible count-based decision.
- **Skip Slice A, keep cold toggles + better passage text:** rejected — that
  is the status quo ADR 0074's table already judged insufficient for
  first-enable (TTS silently no-ops without a voice today,
  `mindmap-studio.tsx:4812`).
- **Generic "assistant actions" framework instead of per-flow machines:**
  rejected — two flows exist today (first-map, Drive); a framework now would
  be abstraction ahead of the third concrete case. Revisit if a fourth
  guided flow appears.
