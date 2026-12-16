# ADR 0150 — NotePanel seam: selection → view-model derivation in `src/lib/note-panel.ts`

- Status: Accepted (refactor, behaviour identical)
- Portable core: `deriveNotePanelModel(snapshot) -> NotePanelModel`, pure
  MapState-in/model-out, no React/DOM/localStorage. Unit-tested in
  `src/lib/note-panel.test.mjs`.
- App shell: `NotePanel` receives `{ model, actions, labels }` + presentation
  props (handles, read-aloud, study toggles) instead of ~45 assembled fields.
  The studio passes a session snapshot (`map, displayMap, selectedId, curLang,
  uiLang, maxLevel, imageUrls, attachmentUrls`) and stop-shapes intent
  callbacks; it no longer builds crumbs, rows, levels, or per-field values.
- `NotePanelRow` (lib) is the former `AsideRow`; `NotePanel.tsx` re-exports it
  as `AsideRow` for any existing import.
- ADR 0146/0148 behaviours (touch edit, tap targets) untouched: the model only
  feeds existing rendering; mobile sheet and desktop rail share the seam.
  Strings stay VI+EN in `strings.ts` (typography-localisation unchanged).
