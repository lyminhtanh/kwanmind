# 0074 — Assistant content audit: refresh the bundled guide passages to the current app

Status: proposed (PO audit session, read-only + this ADR; no feature code changed)

## Context (verified on `origin/main@59f0af4`, not assumed)

The in-app assistant (`GuidePanel.tsx`, `GuideSetupCard.tsx`, `src/lib/guide/*`) is
the ADR 0014/0015/0017 design still running: a first-map reducer flow
(`first-map.ts`, `first-map-machine.ts`), offline bundled how-to passages
(`passages.ts`), and an optional own-Worker AI rewrite (`ai-guide.ts`,
`setup-machine.ts`). Since then the app grew through ~60 ADRs. This audit reads
all five passages, `GuidePanel.tsx`, `GuideSetupCard.tsx`, the first-map flow,
and the ADR set, and checks every claim against current code.

### What exists today

- Exactly **5 passages** (`passages.ts:13-49`): `add-child`, `edit-name`,
  `save-map`, `open-library`, `map-file`. They are also rendered as a browsable
  `<details>` list (`GuidePanel.tsx:264-271`), so coverage there is at least
  visible; chat search over them is the narrow path (below).
- `searchGuide` (`passages.ts:66-99`): substring term-scoring on accent-folded
  text, title +3 / body +1, other-language +1. A passage is kept only if a
  title token matches exactly, **or** ≥2 primary terms hit with score ≥4
  (`passages.ts:88`). Results are **top-3** (`slice(0, 3)`, `:93`), not 5.
- No match ⇒ `GuidePanel.tsx:124-127` answers `t.noGuide`
  ("No guide for this yet.", `strings.ts:380`) and never calls the AI model.
  The optional Worker AI (`askGuideModel`, `GuidePanel.tsx:129-144`) only
  rewrites passages already retrieved, with a warning label. So any topic
  outside the 5 passages is a dead end in chat, even for a configured user.
- First-map flow (`first-map.ts:5-6,58-69`): goals learn/plan/ideas, center,
  ≤3 branches, review-confirm. Still accurate to ADR 0014; it makes no claims
  about newer features and needs no content change except noting multi-root
  (below) if the apply step ever adds a second root.
- `GuideSetupCard.tsx` (5-step own-Worker setup, checksum-pinned worker copy
  `:85-99`) is unchanged in substance since ADR 0017 and is not part of the
  outdated-content problem; its strings still match the code paths it drives.

### (1) Passages/flows that are outdated or now wrong

| Passage | Claim | Current reality (evidence) | ADR |
|---|---|---|---|
| `save-map` (`passages.ts:32-33`) | "deleting the map in the Library only unlinks, it never deletes the cloud file" | Deleting in the Library now moves the map to **Trash for 30 days**, restorable, then permanently purged; "Delete forever" is a separate confirmed action. `strings.ts:250-252` (`trash`, `trashHint`, `deleteForeverConfirm`), `mindmap.ts:2045-2049,2142-2147`, `LibraryPanel.tsx:736`. The passage's sentence is now misleading: it omits Trash entirely and implies delete≈unlink. | 0053 (library trash), 0054 (expiry words) |
| `save-map` | Cloud linking lives in "the Map file panel in More (⋯)" | The panel is now tabbed (File / Cloud / OPML / Share / External-AI) and the cloud tab is a split-pane rail+detail on desktop; there is also a persistent top-bar Cloud button that always opens the panel. `JsonPanel.tsx:43,144,300-323`, `globals.css:201`, `tokens.css:142`. | 0064 (cloud split-pane), 0067 (cloud header button) |
| `open-library` (`passages.ts:39-40`) | "In the Library you create maps, rename them, switch between them and delete them" at "the top-right of the Top Bar (≤480px in ⋯)" | Omits folders, Trash/restore, and the top-bar rework (compact clusters, cloud button). Location wording predates ADR 0062/0067 and must be re-verified against the current header before republication, not carried forward blind. | 0020 (library folders), 0053 (trash), 0062 (top-bar clusters), 0067 (cloud button) |
| `map-file` (`passages.ts:46-47`) | Import/export = JSON box/file; PNG/PDF "in the same ⋯ menu" | Omits the OPML tab (import creates a *new* library entry, unlike JSON replace), the Share tab (read-only link), and the External-AI tab. `JsonPanel.tsx:43`, `mindmap-studio.tsx:3261,3281-3282,4740-4741`, `strings.ts:148,350`. PNG/PDF menu claim is still true (`mindmap-studio.tsx:4610-4611`) but now sits beside OPML/share entries the passage never mentions. | 0029 (OPML), 0037 (read-only share), 0067 (external-AI import) |
| `map-file` / JSON import generally | Passage implies import is a plain paste/file action | ADR 0073 *decides* a confirm-with-"add as new map" choice for JSON import, but it is **not implemented yet** (`doImport` still commits directly, `mindmap-studio.tsx:3662`; clear-history also still fires in one click, `:6016`). The assistant must not describe ADR 0073 behaviour as live until it lands. | 0073 (accepted, unimplemented — verified) |
| `add-child` (`passages.ts:18-19`) | "+ button in the floating toolbar beside it" | The bottom dock/contextual bar rework changed where that affordance sits on narrow screens (icon-only ≤480px, full labels in ⋯). Keyboard/double-click claims still hold; the toolbar-location sentence needs a dock-aware rewrite. | 0060 (bottom dock), 0056/0057 (labels & hint accuracy) |
| `edit-name` (`passages.ts:25-26`) | Double-click to edit, Esc/Ctrl+↵, Shift+Tab split | Still accurate. No change needed beyond keeping it. | 0021 (typing keys) |

### (2) Newer features with NO assistant coverage

None of the following has a passage, a topic entry, or a chat-retrievable
answer; a user asking in chat gets "No guide for this yet." (`GuidePanel.tsx:125`):

- **Cloud split-pane + header Cloud button** (ADR 0064, 0067) — `save-map` predates both.
- **OPML import/export** (ADR 0029) — `mindmap-studio.tsx:3261,4740`, limits in `opml.ts` (`OPML_MAX_BYTES` 2 MiB, `OPML_MAX_OUTLINES` 5000).
- **Style sheets / branch colours** (ADR 0069, 0039, 0033) — `style-sheet.ts:10-83`.
- **Multi-root forest** (ADR 0068) — `mindmap.ts:1221,1784`, `multiroot.test.mjs`. Also relevant to the first-map flow's single-root assumption.
- **External-AI import** (ADR 0067) — prompt/SKILL.md paste-back flow, `strings.ts:239`, `JsonPanel.tsx:40,68`, `mindmap-studio.tsx:1635,4747`; includes a privacy statement the assistant should be able to relay.
- **Trash (30-day) + restore + delete-forever** (ADR 0053/0054) — above.
- **Change-history caps** (ADR 0041, 0073 context): history is capped at
  `HISTORY_MAX_STEPS = 60` (`studio.ts:215,73-77`), a fact users hit when
  recovery stops; no passage mentions it.
- **Branch focus / study focus + signpost** (ADR 0040, 0062, 0065) — `strings.ts:232` (`branchFocus`, `focusShort`); no passage.
- **Presentation walk** (ADR 0028) — `mindmap.ts:611-644`.
- **Outline-first / inline outline editing** (ADR 0024, 0048) — `mindmap-studio.tsx:2329-2369`.
- **Read-only share link** (ADR 0037) and **publish-as-static-page** (ADR 0044); **starter templates** (ADR 0046); **read-aloud** (ADR 0047); **due dates/reminders + pomodoro** (ADR 0045, 0052); **easy-read mode + shortcut** (ADR 0011, 0066); **large-map navigation** (ADR 0071); **editing lock per device** (ADR 0025, 0061).
- **Destructive-action safety** (ADR 0073): once implemented, undo/confirm
  expectations for clear-history, jump-to-past, JSON import, Replace All need
  a passage; until then the assistant must say nothing that implies they exist.

### (3) `searchGuide` matching limits

- **Corpus-bound**: 5 passages is the ceiling. Raising retrieval quality
  without growing the corpus cannot fix coverage (section 2).
- **Threshold**: `keep = titleHit || (primaryTerms >= 2 && score >= 4)`
  (`passages.ts:88`). A one-term question that doesn't exactly equal a title
  token (e.g. "opml", "thùng rác", "focus") returns nothing even if the body
  contains the term once. Unknown-topic questions and thin questions fail
  identically (both → `noGuide`), and the AI lane is never tried without hits
  (`GuidePanel.tsx:123-127`).
- **Substring scoring, no semantics**: `title/body.includes(term)` over folded
  text (`:79-86`); no stemming, synonyms (VI/EN only via other-language +1),
  or typo tolerance. The existing tests (`passages.test.mjs:7-28`) pin only
  the 5 canonical questions and the ≤3 cap.
- **Top-3 cap** (`:93`): fine for 5 passages; with a larger corpus it will hide
  the 4th+ relevant passage. The task brief's "5 passages" referred to corpus
  size; the returned cap is 3 — both numbers matter for the refresh.

## Decision

Refresh assistant content in a follow-up implementation item (not this ADR):

1. **Rewrite `save-map`** — tabbed File/Cloud panel + split-pane + top-bar
   Cloud button; unlink ≠ delete; deleting a map goes to Trash (30 days,
   restore, then permanent purge) and never touches the cloud file; Drive
   wording kept current with `strings.ts:122,324`.
2. **Rewrite `open-library`** — verify the current header entry point against
   code first, then describe folders, switching, Trash/restore; drop the
   stale ≤480px claim unless re-verified.
3. **Rewrite `map-file`** — JSON (box/file), OPML (new-map import, size
   limits), share link, external-AI paste-back, PNG/PDF locations; state the
   JSON-replace vs OPML-add-as-new difference honestly, and **do not**
   describe ADR 0073's confirm flow until it is implemented.
4. **Add passages** (VI+EN, one concept each, same style): cloud panel &
   Drive; OPML; trash/restore/delete-forever; external-AI import (+ its
   privacy line); style sheets; multi-root; branch/study focus; presentation;
   outline editing; history cap (60 steps) & jump-to-past; share link &
   publish; templates; read-aloud; due dates/pomodoro; easy-read shortcut;
   large-map navigation. Each new passage lands with a `passages.test.mjs`-style
   canonical-question test in both languages.
5. **Retrieval**: keep offline substring scoring, but (a) lower the keep rule
   so a single strong body/title term can return the passage (e.g. title-token
   OR ≥1 primary term with score ≥3), (b) keep the top-3 cap, (c) add tests
   for one-term and misspelled-ish queries, and (d) when nothing matches, say
   which topics *are* covered (point at the browsable list) instead of a bare
   "No guide for this yet." Do not add embeddings or a network index; the
   no-content-leaves-device rule (ADR 0014/0017) stands.
6. **First-map flow**: no content change now; revisit only if/when the apply
   step supports a second root (ADR 0068).
7. **Destructive actions**: add the ADR 0073 passage in the same PR that
   implements ADR 0073, not before.

Out of scope: Worker AI setup (`GuideSetupCard.tsx` — verified still
consistent), LangGraph (ADR 0015, retired by ADR 0014's reducer), any feature
code.

## Consequences

- Implementation touches `passages.ts` (+ tests) and, for the no-match hint,
  `strings.ts` (new VI+EN keys) / `GuidePanel.tsx:124-127` only.
- Risk: passage text drifting again — mitigated by the canonical-question
  tests and by keeping claims tied to `strings.ts` labels that already exist.
- Skipped: live UI verification of the top-bar Library entry point (cited as
  re-verify, not asserted), and any check of `ai-guide.ts` answer quality
  (grounded in retrieved passages by construction, `GuidePanel.tsx:129-144`).
