# 0080: NodePanel polish — token file pickers, a readable colour picker, and two audit items refuted

- Status: Accepted (PO session on audit C-nodepanel, 2026-12-10)
- Amends: ADR 0063 (Ngăn chi tiết groups) presentation only; no data change.

## Context

Audit C-nodepanel rated the Ngăn chi tiết 6/10 and left four Medium items
claimed still open: native file inputs (#5), overlapping colour labels and a
faint Default/None (#6), no dialog when adding a child (#10), and mixed
EN/VI text (#13). Checked against current `main`, two were real and two
were already handled.

## Decisions

1. **File pickers use app buttons, never the native input face (#5, real).**
   The Ảnh trong node and File đính kèm inputs in `NotePanel` rendered the
   OS-native "Choose File / No file chosen" control. They now follow the
   existing JsonPanel pattern: a hidden `<input type="file">` driven by a
   token-styled button labelled with the localised strings (`attachImage` /
   `attachFile` in `strings.ts`, VI+EN unchanged). Triggering stays the
   native picker; only the visible face is ours. No drag-drop zone is
   added here (deferred; a drop target is a bigger surface than this fix).
2. **Colour picker labels wrap; "Mặc định" shows as the active choice
   (#6, real).** `TopicColorPicker` buttons already carried dot + label,
   but the shared 4-column icon grid squeezed long labels ("Oải hương" /
   "Lavender") at panel width. The picker now uses a 2-column grid with
   wrapping labels inside the colour picker only (IconPicker/ShapePicker
   grids unchanged). The none/Default button was `disabled` whenever no
   colour was set, reading as inert; it is now always enabled (unless
   locked), carries `aria-pressed`, and shows "✓ Mặc định" bold/inverted
   via the existing `button.on` token style when it is the current value.
   Colour chips already render through `--topic-*` tokens; no hex added.
3. **No dialog on Thêm is by design (#10, refuted).** Adding a topic calls
   `addChildAndEdit` (`mindmap-studio.tsx`), which runs
   `addChildSession` (`src/lib/studio.ts:416`) → `openedNewTopic`, putting
   the new Chủ đề into inline edit at the node itself (ADR 0072 editing
   keys: Enter commits, Esc cancels). A modal dialog would fight that
   contract; nothing changes.
4. **EN/VI mixing is the bilingual map, not the chrome (#13, refuted).**
   Every panel label comes from `strings.ts` under the single UI language;
   the audit screenshot paired an EN UI with the map's own second-language
   topic lines, which are content, not interface text. Glossary terms
   (Ảnh trong node, File đính kèm, Nhãn màu) stay locked in both
   dictionaries; nothing changes.

## Verification

- `npm run lint`, `typecheck`, `test:unit` green; panel Playwright spec
  green; before/after screenshots of the media group and colour picker
  captured in the audit scratch folder.

## Not doing

- No topbar/library/mobile-floatbar changes; no drag-drop onto the panel;
  no context-menu or Present changes (separate audit items, other PRs).
