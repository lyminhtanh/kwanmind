# ADR 0074: Assistant-first for advanced features — direct UI stays for frequent/safe work, the assistant coaches the buried, rare and destructive

- Status: Proposed
- Date: 2026-12-10
- Context sources: current UI surface on `origin/main` (`mindmap-studio.tsx` header + `⋯` more menu, `studio/Dock.tsx`, `studio/NotePanel.tsx` detail panel, `studio/JsonPanel.tsx` Cloud/file panel tabs, `studio/strings.ts`) and end-user synthesis items #13 (two help systems), #15 (buried features), #24 (Guide AI-install card) in `enduser-stack-synthesis.md`.

## Question

Should advanced features move *into* the assistant (GuidePanel / "Trợ lý") instead of being exposed in direct UI?

## Decision

**Both, per feature — not a wholesale move.** Frequency, destructiveness,
novice discoverability and mobile space decide each feature (table below):

- **Stays direct** — high-frequency, low-destructiveness, cheap on mobile:
  canvas editing, undo/redo/fit, zoom, detail-level segment, topic text,
  outline, easy-read pill.
- **Moves to assistant-guided flow** — rare, destructive, or multi-step with
  prerequisites the novice cannot see: cloud conflict resolution, share-link
  too-large fallback, JSON import overwrite, external-AI import, Cloudflare
  worker setup, pomodoro/due/TTS first enable. The direct button remains only
  as the *final confirm* inside the guided flow, never as a cold entry point.
- **Both (direct entry + assistant coach)** — features that must be one tap
  for power users but are undiscoverable/confusing cold: share, history
  clear/export, find/replace, publish-web, templates/starter maps, theme/
  canvas style, due dates, read-aloud. Direct entry opens the panel *with* a
  one-line coach hint and, on failure/precondition-miss, offers "Hỏi trợ lý"
  inline instead of a dead end.

Rules that follow from the synthesis evidence:

1. **One help system (#13).** `?`/Shortcuts and the Sprout Guide button open
   the *same* Guide search. No-match answers offer 2–3 nearest topic chips,
   never a bare "Chưa có hướng dẫn". `hủy`/`trợ giúp` are recognised at every
   guide step, not only steps 2–3.
2. **No buried feature without a signpost at its surface (#15).** Every
   advanced feature gets either a direct entry where it is used (TTS in `⋯`,
   theme toggle on header, decor in the detail panel) or an assistant coach
   entry — never only a folded group with an abstract name, and never
   "enable package → silently opens a different panel" (the pomodoro bug).
3. **Guide AI card demoted (#24).** The 5-step Cloudflare worker setup becomes
   one dismissible footer line in GuidePanel (local "đã bỏ qua" flag), shown
   on demand. Offline-first: guide answers must work with no AI configured;
   AI is an optional upgrade, never interleaved mid-Q&A.
4. **Destructive stays guarded, assistant explains *before* acting** (per
   ADR 0073): assistant-guided flows preview the consequence in plain words
   and keep the existing confirm + undo. The assistant never executes a
   destructive action from chat text alone.
5. **Mobile space is a hard constraint.** Assistant flows reuse the existing
   bottom-sheet pattern; no new persistent chrome. Anything added to header/
   dock must retire or fold something else on the ≤899px layout.

## Decision table

Criteria: F = frequency of use, D = destructiveness, N = novice
discoverability problem today, M = mobile space cost of direct exposure.
"H/M/L" qualitative, from the synthesis flows.

| Feature (surface today) | F | D | N | M | Decision |
|---|---|---|---|---|---|
| Canvas edit, add/rename topic, outline edit | H | L | L | L | **Direct** — untouched |
| Undo/Redo/Fit, zoom, detail-level (Dock) | H | L | L | M (dock overflow) | **Direct** — keep; no assistant involvement |
| Easy-read pill | H | L | L | L | **Direct** — keep as the labelled-state pattern to copy |
| Topic definition VI/EN, due date, make-task (NotePanel) | M | L | M (silent replace on language switch; due buried) | M | **Both** — direct fields stay; assistant coach explains bilingual emptiness + "chỉ nhắc khi mở app" at the control |
| Style groups: colour/shape/icon/image/link (NotePanel folded groups) | M | L | H (abstract folded names) | H | **Both** — un-fold decor at surface; assistant "trang trí nhánh này" guided flow |
| Read-aloud TTS (package, absent from `⋯`) | L | L | H | M | **Both** — add `⋯` entry; first enable via assistant flow (pick VI/EN + thử giọng) |
| Due reminders / Pomodoro / focus packages (registry chips) | L | M (wrong panel opens) | H | M | **Assistant-guided first enable**, then direct chip; enabling opens *that* package's panel only |
| Templates / starter maps | L (per map) | M (replace current?) | M | M | **Both** — Library entry direct; assistant flow previews "sẽ thay bản đồ hiện tại" before applying |
| Find & Replace | L | **H** (Replace-all ≤20 now) | M | M | **Assistant-guided** — preview count/consequence in flow; direct panel keeps confirm per ADR 0073 |
| History: jump-to-past, clear, trim, export | L | **H** (kills future / deleted content in export) | M | L | **Both** — panel direct; assistant explains before/after diff + undo; clear/export only via guided confirm |
| Library, folders, trash restore/delete-forever | M | **H** (delete forever) | M (trash buried) | M | **Both** — direct; assistant coach on "Xóa vs Xóa hẳn", trash location |
| Presentation mode + notes | L | L | M (Esc kills session) | L | **Direct** + assistant "trình bày lần đầu" rehearsal flow |
| Share link / share page / publish-web (JsonPanel Share tab) | L | **H** (privacy, irrevocable link) | H (8000-char dead end) | M | **Assistant-guided** — coach estimates length *before* confirm, offers "Xuất trang chỉ-đọc ngay" inline on too-large; direct buttons remain as final confirm |
| File tab: import/export/copy JSON, reset-to-sample | L | **H** (overwrite, no ask today in places) | M | M | **Assistant-guided** for import/reset; export/copy stay **direct** |
| OPML export | L | L | M | L | **Direct** (one-shot, safe) |
| Cloud tab: save/open Drive/FSA, unlink, overwrite-on-conflict | M | **H** (overwrite cloud copy) | H (two save buttons, conflict) | H | **Assistant-guided** for conflict/unlink/first-link; **direct** save button stays, with status word always visible |
| External-AI import (JsonPanel `extai` tab) | L | M (save-to-library) | H (multi-step) | H | **Assistant-guided** — this *is* an assistant flow already; keep preview gate, move entry coaching into GuidePanel |
| Cloudflare worker AI setup (GuideSetupCard) | L | L | H (interrupts Q&A) | H | **Assistant-guided, on-demand only** — demoted per rule 3; never auto-shown |
| Keyboard shortcuts (`?`) | L | L | — | L | **Moves into Guide** — `?` opens Guide search (rule 1); shortcut list becomes a Guide topic, not a separate static panel |
| Guide first-map flow | L | L | L | M | **Stays** as the assistant's core flow |

## Phased migration (smallest first; each phase is its own PR)

### Phase 1 — one help door + coach signposts (no feature moves; docs/labels/flow-text only)

Scope, deliberately the smallest change that fixes #13/#24 symptoms:

1. `?` opens GuidePanel search instead of the static Shortcuts panel;
   Shortcuts content becomes a searchable Guide topic. Guide no-match
   renders 2–3 nearest-topic chips. `hủy`/`trợ giúp` recognised at every step.
2. GuideSetupCard demoted to a dismissible footer line in GuidePanel with a
   localStorage "đã bỏ qua" flag; nothing AI-related renders mid-Q&A.
3. "Hỏi trợ lý" inline link added at the three known dead ends: share
   too-large message, cloud-conflict dialog, disabled "Lưu vào Thư viện"
   without preview. Each opens GuidePanel pre-seeded with that topic.
4. Copy-only: every package-enable toast/panel names the package actually
   enabled (fixes the pomodoro-wrong-panel symptom at the text level;
   behaviour fix rides Phase 2).

Exit criteria: no code path shows two different help surfaces; the AI card
never appears uninvited; the three dead ends each offer a coach entry.
No existing direct button is removed in this phase.

### Phase 2 — guided first-enable for packages + destructive flows

Assistant-guided first enable for TTS, due reminders, Pomodoro/focus
(due-date/TTS/package panels open only their own surface); Find/Replace
preview and History clear/export move behind guided confirm flows per
ADR 0073. Direct entries remain for returning users.

### Phase 3 — file/cloud/share coaching completion

Import/reset overwrite, cloud first-link + conflict, and share
length-estimate/too-large fallback become assistant-guided flows with the
direct button demoted to final-confirm. External-AI import entry coaching
moves fully into GuidePanel.

### Phase 4 — surface declutter (only if Phases 1–3 telemetry/user flows warrant)

Retire/fold direct entries that the assistant now covers (e.g. duplicate
cloud save buttons, folded style/media groups) — one retirement per PR,
mobile space reclaimed into the dock fold. Nothing is removed in Phases 1–3.

## Consequences

- Positive: one discoverable help/coach surface; destructive and multi-step
  features gain plain-language previews; mobile chrome does not grow;
  power-user direct paths for frequent work are preserved.
- Negative/risks: assistant-guided flows are more code than direct buttons
  (mitigated by phasing and by keeping direct final-confirm); GuidePanel
  becomes load-bearing — its offline answers must stay good with no AI key;
  risk of "assistant as maze" if guided flows nest — each flow must be
  ≤3 steps to the direct confirm, with `hủy` always available.
- Non-goals: no LLM requirement added; no feature code deletion in this ADR;
  no new persistent UI chrome.

## Alternatives considered

- **Move everything advanced into the assistant:** rejected — breaks
  frequency path for history/share/cloud-returning users, grows GuidePanel
  into a second app, and fails the mobile test (chat sheet + canvas).
- **Keep everything direct, only relabel:** rejected — does not fix #13
  (two help systems), #15 (buried features), or the multi-step dead ends;
  labels cannot preview a 20-result Replace-all or an 8000-char share limit.
- **Assistant-only entry, no direct buttons at all for advanced features:**
  rejected — slower for repeat use and hides capabilities from users who
  never open the assistant.
