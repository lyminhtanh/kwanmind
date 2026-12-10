# Unified editing key semantics: one key contract for Map and Outline

Status: accepted, implemented (feat/key-semantics, 2026-12-10). Originally
ADR-only (PO synthesis #2 / flows 3+20); the implementation PR carries the
key handlers, the generated Shortcuts/Guide rows, and ADR 0048's amendment. Supersedes the key rows of ADR 0048
(`0048-outline-inline-editing-core.md`) where they conflict — notably its
"Esc / Ctrl(⌘)+Enter … Giống canvas" row, which is factually wrong against
current code (see Evidence).

## Problem

The same physical key does opposite things depending on which surface is
editing, and the two user-facing help surfaces contradict each other.
Verified against `origin/main@47f9687` (2026-12-10) via `git show`:

| Key (while editing text) | Map / canvas today | Outline (Dàn ý) today |
|---|---|---|
| `Esc` | **Commit** draft and finish (`mindmap-studio.tsx:5001-5004` → `finishEdit`) | **Discard** draft, keep old text (`OutlineView.tsx:225`) |
| `Ctrl/⌘+Enter` | Commit and finish | Commit and finish |
| `Enter` | Commit → new sibling, edit it (`:5013-5017`) | Commit → new sibling, edit it (`OutlineView.tsx:228-232`); **except while filtered/searching: commit and finish** (`:227`) |
| `Tab` | Commit → **new child** of current topic, edit it (`:5018-5022`) | Commit → **indent current topic** under preceding sibling (`:233-235`) |
| `Shift+Tab` | **Split topic at cursor** into two topics (no-op at root) (`:5005-5011`) | Commit → **outdent** current topic (`:233`) |
| Blur / tap outside | Commit (`onBlur={finishEdit}`) | Commit (`OutlineView.tsx:217`) |

Not editing, for completeness: Map `Tab`/`Enter` on a selected topic add
child/sibling (`Shortcuts.tsx` rows 1–2); Outline `F2`/`Enter` on the
selected row starts editing (`OutlineView.tsx:249`). These do not conflict
and are unchanged by this ADR.

Doc contradiction, also verified:

- Guide passage `add-child` (`src/lib/guide/passages.ts`) says Tab/Enter
  "chỉ hoạt động khi … bạn không đang sửa chữ" (only when **not** editing).
  `Shortcuts.tsx` rows 1–2 say "Tab/Enter, kể cả khi đang sửa" (including
  while editing). The code does the Shortcuts version in both states.
- Guide passage `edit-name` says Esc finishes and clicking away keeps the
  typed text — true for the Map, false for Outline Esc (discard).
- `Shortcuts.tsx` already has to warn inline that Outline `Shift+Tab` is
  "khác canvas" — an admission, not a contract.
- In-editor hints disagree by omission: Map `strings.ts:35`
  ("Esc hoặc ⌘/Ctrl+Enter để xong · Shift+Tab tách chủ đề", also only an
  `aria-label`) never says Esc commits; Outline `strings.ts:22` shows the
  (correct-for-Outline) "Esc/Ctrl+Enter=xong" only after editing starts.

A user who learns "Esc = cancel" in Outline silently **saves** a mistaken
rename on the Map; a user who presses `Shift+Tab` expecting outdent on the
Map **splits their topic in two** at the cursor. Flow 3 rates this
"Nghiêm trọng"; synthesis item #2 rates it [Chặn].

## Decision

### 1. One key contract, keyed by editing state — not by surface

| Key | While editing (Map **and** Outline) | While not editing |
|---|---|---|
| `Enter` | Commit draft → create sibling → edit the new sibling | Map: add sibling (focus stays on canvas). Outline row selected: start editing that row (unchanged) |
| `Ctrl/⌘+Enter` | Commit draft → finish editing | — |
| `Esc` | **Discard draft, keep previous text, finish editing** | Closes panels/dialogs (existing global behaviour, unchanged) |
| `Tab` | Commit draft → **indent the edited topic** (becomes child of preceding sibling; no preceding sibling = no-op beyond commit) | Map: add child topic (unchanged). Outline has no not-editing `Tab` (rows are not a tab stop chain) |
| `Shift+Tab` | Commit draft → **outdent the edited topic** (no-op at root / child of root stays) | — |
| `Alt+Enter` | **Split topic at cursor** into two topics, edit the second half. Map only (see §3) | — |
| Blur / tap outside | Commit draft → finish editing (unchanged) | — |
| `F2` | No-op while already editing (unchanged) | Start editing selected topic/row (unchanged) |

Notes and rationale:

- **Esc = cancel everywhere** is the universal text-editor convention and
  the semantics Outline (and ADR 0048's intent) already implement. Map
  gains the cancel path it currently lacks entirely — there is today no
  keyboard way to abandon a canvas edit. Commit stays one key away
  (`Ctrl/⌘+Enter`) and on blur. This is a deliberate behaviour change on
  the Map; §5 covers the hint/migration text. `Esc` discarding must win
  the race against the input's `onBlur` commit (the existing
  `guardFinishing`/`finishingRef` guards in both surfaces are the
  mechanism; the implementation PR must test Esc-then-blur).
- **Enter = commit + new sibling** is kept in editing state on both
  surfaces: it is already the shared behaviour, it is the core
  mind-map data-entry rhythm (type name, Enter, type next name), and
  every other app the user comes from does not offer "restructure my
  outline" on Enter. The one exception — Outline while
  filtered/searching, where Enter commits and finishes because there is
  no valid sibling position in a filtered view (`OutlineView.tsx:227`) —
  is **kept and documented as the single named exception** in the
  contract table below, not left as a surprise.
- **Tab/Shift+Tab = indent/outdent the edited topic on both surfaces.**
  This picks the Outline pairing (a matched pair operating on the topic
  you are editing) over the Map pairing (Tab = new child, Shift+Tab =
  split), because a pair must mean one thing: today `Shift+Tab` is the
  dangerous divergence (split vs outdent). Cost, accepted explicitly:
  the Map "type name → Tab → type child name" sequential flow changes —
  after `Tab` while editing, the just-typed topic is indented under its
  preceding sibling and stays in edit/focus, it does not spawn a new
  child editor. Users who want a new child press `Tab` while **not**
  editing (unchanged, and the Guide's `add-child` passage is rewritten
  to describe exactly that state split). Outline `Tab` with no preceding
  sibling and `Shift+Tab` at root are documented no-ops (commit happens,
  level does not change) — the hint text in §4 says so.
- **Split-at-cursor moves to `Alt+Enter`** (editing, Map). It needs a
  home that is not a lie about outdenting; `Alt+Enter` is unused in both
  editing handlers today. Outline keeps no split key: its row input is a
  single-line rename field with no cursor-split concept, and splitting
  is a Map text operation. This asymmetry is about the operation
  existing, not about the same key meaning two things — the contract
  states it per-key, per-state (§2), so no key ever means two things.

### 2. The contract is a single data table; both docs are generated from it

Introduce one exported key-contract table (implementation PR's choice of
module; `src/lib/` alongside the other pure editing helpers, since both
`Shortcuts.tsx` and `src/lib/guide/passages.ts` must import it) that
enumerates, per key: state (editing / not editing), surface constraint
if any (Map-only `Alt+Enter`; Outline filtered-Enter exception), action,
and the VI/EN user-facing wording.

- **`Shortcuts.tsx` is the source of truth for users** — it is the panel
  `?` opens, it is tabular, and it already carries the per-surface rows.
  But it must stop being hand-written prose: its editing rows are
  rendered from the contract table.
- **Guide passages are generated/checked against the same table** and
  never hand-state key behaviour independently. `add-child` and
  `edit-name` in `passages.ts` are rewritten in the implementation PR to
  only claim what the contract says (this ADR's implementation is not
  complete while either passage contradicts the table; add a unit test
  asserting the passages' key claims match the contract — e.g. no
  passage may contain "không đang sửa" for a key whose contract row
  includes the editing state).
- Therefore: if Shortcuts and Guide ever disagree again, Shortcuts
  (generated) wins and the Guide text is the bug.

### 3. Surface-specific rows that remain (stated, not hidden)

- `Alt+Enter` split: Map editing only. Outline: no equivalent key;
  the ＋/buttons remain the way to add topics there.
- Outline filtered Enter = commit-and-finish: the one editing-state
  exception to "Enter = new sibling", rendered as its own contract row
  and its own Shortcuts line ("Dàn ý (đang lọc): Enter = xong").
- Not-editing keys differ by surface by nature (Map selection vs Outline
  row selection) and are not part of the unification.

### 4. In-editor hints must state the committed semantics, in words

Both editing surfaces show a visible hint while editing (Map currently
has aria-label only — `strings.ts:35` via `mindmap-studio.tsx`; that
must become visible text like Outline's `km-ol-hint`):

- Map: "Enter: dòng mới ngang hàng · Esc: hủy, giữ chữ cũ · Ctrl/⌘+Enter: xong · Tab: thụt cấp · Shift+Tab: lùi cấp · Alt+Enter: tách chủ đề tại con trỏ"
- Outline: same sentence minus `Alt+Enter`, plus the filtered variant
  when filtered: "Đang lọc: Enter = xong".
- The vague existing strings ("Esc để xong", "Esc/Ctrl+Enter=xong") are
  replaced; "xong" alone never again stands for two different outcomes
  (commit vs discard).

### 5. Consequences and migration

- Behaviour change (Map): `Esc` now discards; `Tab` while editing now
  indents instead of adding a child; `Shift+Tab` while editing now
  outdents instead of splitting; split moves to `Alt+Enter`. Users with
  the old Map muscle memory lose the "Tab spawns child while typing"
  flow and gain a cancel path. Mitigation is the §4 hint plus the
  regenerated Shortcuts/Guide rows landing in the same PR as the code —
  docs and keys never ship separately.
- ADR 0048 is amended by link: its Esc row becomes "Esc = hủy draft"
  on both surfaces (its "Giống canvas" claim is corrected), its
  Tab/Shift+Tab rows become the unified indent/outdent pairing, and its
  deliberate-divergence note is removed.
- Existing pure ops are reused (`setText` for discard = simply not
  committing the draft; `moveTopic` for indent/outdent on the Map via
  the same helpers Outline uses, `outlineIndentParentId` /
  `outlineOutdentParentId` in `src/lib/mindmap.ts`; `splitTopicSession`
  re-bound to `Alt+Enter`). No new editing engine.
- Tests required by the implementation PR: per-surface key-handler
  tests for the full §1 table (including Esc-then-blur discards, Tab
  with no preceding sibling, Shift+Tab at root, Outline filtered
  Enter), and the passages-vs-contract consistency test from §2.
- Out of scope: touch affordances for entering/leaving edit (flow 3
  pain 4), "↪ Thụt / ↩ Lùi" button labels (flow 3 pain 5), and merging
  the `?` panel with Guide search (flow 20 pain 1) — separate items;
  this ADR only guarantees that whatever those surfaces show, they show
  this table.

## Evidence (origin/main@47f9687, 2026-12-10)

- Map editing handler: `src/components/mindmap-studio.tsx:4991-5025`
  (Esc/Ctrl+Enter → `finishEdit()` commit; Shift+Tab →
  `splitTopicSession`; Enter → `commitAndAddSiblingSession`; Tab →
  `commitAndAddChildSession`); blur commits at `:4983`.
- Outline editing handler: `src/components/studio/OutlineView.tsx:217`
  (blur commit), `:225` (Esc discard), `:226-227` (Ctrl+Enter /
  filtered-Enter commit-finish), `:228-232` (Enter → sibling),
  `:233-235` (Shift+Tab outdent / Tab indent).
- Docs: `src/components/studio/Shortcuts.tsx` rows 1–5 + Outline rows;
  `src/lib/guide/passages.ts` passages `add-child`, `edit-name`;
  hints in `src/components/studio/strings.ts:19,22,35` (VI) and
  `:221,224,237` (EN).
- Prior decision: `docs/adr/0048-outline-inline-editing-core.md`
  interaction-contract table (Esc/Tab rows corrected by this ADR).
- PO inputs: scratch synthesis item #2, flow 3 (edit-in-Map/Outline),
  flow 20 pain 5 (Shortcuts vs Guide contradiction).
