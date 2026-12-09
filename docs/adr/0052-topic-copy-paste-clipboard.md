# Copy & paste a Chủ đề (branch clipboard)
Status: accepted (PO decision, implemented with this ADR) — supersedes ADR 0050 only on "No paste in v1"

## Context
PO feedback round 6, priority 2: the empty-canvas menu had no Paste, and paste-a-branch is the MindNode/SimpleMind reflex. ADR 0050 had explicitly deferred paste "when node copy exists"; the node menu (ADR 0049) and unicode-free `TopicInput` file shape make a branch clipboard safe now.

## Decision
- **Copy = whole branch** (Chủ đề + all descendants), all fields: text (all languages), Định nghĩa, checkbox `done` (incl. `null`), Biểu tượng, Hình dạng, Nhãn màu, Hạn, Liên kết ngoài, `collapsed`. Excluded: `id` (fresh on paste), parent (paste target), x/y (layout places it; free mode anchors at the click point, ADR 0050).
- **Cross-links:** internal to the copied branch are remapped to fresh ids; links leaving the branch are dropped at copy.
- **Images/attachments travel as refs only** (ADR 0038/0042): sanitize via `sanitizeNodeImage`/`sanitizeAttachment`; attachment ids are renewed on paste, refs/hashes kept. Same device: blob already in the shared media store, shows immediately. Other device: ref dangles, node shows no image/file, a notice is shown — accepted, never an error.
- **Payload:** plain JSON `{app:"kwanmind",kind:"topic-branch",v:1,topics:[ClipboardTopic…],links:[{from,to}]}` written with `navigator.clipboard.writeText`, plus an in-tab memory fallback when permission is denied. Clipboard topics are `TopicInput`-shaped plus `done`/`collapsed`/`src` (source id, clipboard-internal, for link remap). Foreign/invalid text parses to no-op.
- **Paste targets:** node menu → child of the clicked Chủ đề, and (amended) Paste as sibling — child of the clicked Chủ đề's parent, inserted right after it among siblings, hidden for the root; empty-canvas menu → child of the selected Chủ đề (root if none), at the click point in free mode (ADR 0050 semantics, label splits selected "Dán Chủ đề (làm con của Chủ đề đang chọn)" vs none "Dán Chủ đề (vào gốc)"); Ctrl/⌘+V → paste as sibling of selected (root: into root; amended 2nd — matches the mindmap-app reflex, PO cross-platform feedback round 9 priority 3). After paste the first pasted root is selected, no text editing. Repeat paste mints fresh trees each time.
- **Copying the root** copies its children as a forest; **multi-selection** copies only selection roots (no Chủ đề inside another selected branch), order preserved.
- **Level** is recomputed from the new parent (relative depth kept, capped at 3, never below parent).
- **Keys:** Ctrl/⌘+C/V only when not editing text; Ctrl/⌘+V = paste as sibling of selected (amended 2nd; on the root both keys coincide — into the root); Ctrl/⌘+Shift+V = paste as child of selected and focus is not in input/textarea/contentEditable/select — native text copy wins there. **No Ctrl+X/Cut in v1** (drag-to-reparent already moves). Paste from other apps is out of v1.
- **Undo:** the whole paste is one `commitMap` step via `pasteTopicSession` — one Ctrl+Z removes the branch. Locked maps hide Paste entirely (keyboard paste also refused); presentation/editing show nothing. Paste menu items appear only when a valid clipboard payload exists — in-tab memory ∪ system clipboard probe (probed on menu open / window focus / after a keyboard paste; permission denied ⇒ rely on in-tab memory only, no error). (Amended)

## Consequences
Empty-canvas menu grows 2→3 items max (its paste label may read "vào gốc" when nothing is selected); node menu grows by one sibling-paste item — accepted.  `Shortcuts.tsx` gains a copy/paste row. Known risk accepted: the system clipboard holds plain JSON, so pasting into a text field shows JSON (v1). No new history, no blob embedding, no MIME type.

## Verification
Unit: `src/lib/topic-clipboard.test.mjs` (branch fields, internal-link remap + external drop, fresh ids/levels, attachment id renewal, ref preservation, one-undo-step, locked refusal, foreign payload ignored). E2E covered by existing empty-canvas/node menu specs.
