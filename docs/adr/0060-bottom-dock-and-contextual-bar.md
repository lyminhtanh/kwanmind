# 0060 — Bottom dock and node contextual bar: fixed core, contextual extras

Status: accepted (PO decision; amends ADR 0048 and ADR 0055 where stated).
Implementation: PR implementing this ADR (feat/dock-contextual-matrix, stacked
on PR #109 which carries this file) — `bottomMore` deleted, mobile contextual
bar docked above the dock with Con/Tập trung nhánh/Ô việc/⋯, "Xong/Done" renamed to
"Ô việc/Checkbox" with `aria-pressed={done !== null}`.

## Context checked in code (origin/main at decision time)

- `src/components/studio/Dock.tsx`: bottom dock = Undo, Redo (hidden at
  ≤480px into the ⋯ popover, `bottomMore`), Detail-level segmented
  (Gọn/Chi tiết/Đầy đủ) with footnote `levelDetailNote`, Fit, Zoom ⋯ popover,
  Root. ADR 0055 already mandates ≤480px two-row wrap and "Undo/Redo never
  folded"; the `bottomMore` fold contradicts it and is removed by this ADR.
- `src/components/mindmap-studio.tsx` floatbar (anchored to the selected
  node): `+ Con` always; desktop-only `◎ Tập trung nhánh / ◎ Focus branch`, `⊕ Cùng cấp`, `☑ Xong`,
  `Thu/mở` (only when the node has children); `⋯` always. On narrow screens
  only `Con` + `⋯` are shown. Root node: `Con` + `⋯` only.
- `done` is tri-state (`src/lib/mindmap.ts:166`): `null` = no checkbox,
  `false` = Việc chưa xong, `true` = Việc đã xong. The floatbar "Xong/Done"
  button does **not** complete anything: it toggles `null ↔ false`
  (add/remove the checkbox). Completion happens only by ticking the checkbox
  rendered on the node itself. The label "Xong/Done" is therefore misleading.

## Decision

Two surfaces, no overlap of duties:

1. **Bottom dock (always rendered, app-level verbs only).** Fixed core on
   every width/mode: Hoàn tác, Làm lại, Mức chi tiết (segmented + footnote
   where width allows), Vừa khung, Thu phóng (⋯ popover: Thu nhỏ/Phóng to),
   Về gốc. Nothing in the core is hidden, folded into ⋯, or scrolled
   away (ADR 0055 invariant reaffirmed; the ADR 0048 narrow Redo fold is
   deleted, not relabelled) — sole exception per ADR 0067: the user may
   actively collapse the dock to a minimal pill that still keeps
   Hoàn tác/Làm lại visible. Fit bottom inset = measured dock height + 16px
   at every width (replaces the fixed 72px FIT_INSETS.bottom for the dock). At ≤480px: two-row wrap, row 1 = Hoàn tác /
   Làm lại / Vừa khung / Về gốc, row 2 = Mức chi tiết + Thu phóng ⋯.
   The detail footnote shows only above 640px (ADR 0048 unchanged); below
   that the segmented buttons keep their tooltips.
2. **Node contextual bar (floatbar, node-level verbs only).** Rendered only
   while a node is selected (`showFloatbar && selTopic && selPos`), anchored
   at the node on desktop — spatial adjacency beats a bottom bar there.
   On mobile (≤480px) it is docked as a bar directly above the bottom dock
   (thumb zone, no canvas-covering float near the keyboard), showing the
   same three primary verbs.

### Visibility table

| Control | Desktop, no selection | Desktop, node selected | Mobile ≤480px, no selection | Mobile ≤480px, node selected |
|---|---|---|---|---|
| Hoàn tác / Làm lại (dock) | shown, disabled if stack empty | shown | shown (row 1) | shown (row 1) |
| Mức chi tiết + footnote | shown; footnote >640px | shown | shown (row 2), no footnote | shown (row 2), no footnote |
| Vừa khung / Thu phóng ⋯ / Về gốc | shown | shown | shown | shown |
| `+ Con` (contextual) | hidden | shown | hidden | shown |
| `◎ Tập trung nhánh / ◎ Focus branch` — focus branch | hidden | shown, except root | hidden | shown, except root |
| `☑ Ô việc` — add/remove checkbox | hidden | shown, except root; `on` only when `done !== null` | hidden | shown, except root |
| `⊕ Cùng cấp` | hidden | shown, except root | hidden | inside ⋯ menu |
| `Thu/mở` collapse | hidden | shown only when node has children | hidden | inside ⋯ menu, only with children |
| `⋯` node menu | hidden | shown (full `NodeActionsMenu`) | hidden | shown |

Locked maps: contextual mutating buttons stay visible but `disabled`
(current behaviour) — visibility never depends on lock state.

### "Done" ruling

The contextual button is **not** a completion toggle and must not be named
"Xong/Done". It adds/removes the Việc checkbox (`null ↔ false`), exactly as
today's `setDone` call does. Rename its visible label to "Ô việc" /
"Checkbox" (glossary term already used for `aria-label={t.checkbox}`),
`aria-pressed` reflects `done !== null`, and the tick-to-complete run stays
on the node's own checkbox. No second completion path is created in the bar:
two ways to finish a Việc would split the state explanation.

### Consequences

- Removes the last ADR 0013/0048-era fold that contradicts ADR 0055.
- Mobile gains direct `Tập trung nhánh` / `Focus branch` and `Ô việc` (today: menu-only) — the two
  verbs a selecting user most plausibly wants; Sibling/Collapse stay in ⋯
  to keep the bar ≤4 targets at ≥48px.
- Acceptance (e2e): at 360px with a node selected — dock row 1 fully visible
  with no scroll; contextual bar shows Con/Tập trung nhánh/Ô việc/⋯; deselecting hides
  the bar and the dock is unchanged; toggling Ô việc never sets `done=true`.

## Amendment (2026-12-10, PO label fix)

Floatbar branch button label is `Tập trung nhánh` (VI) / `Focus branch` (EN) — the same wording as its `aria-label`/`title` (`branchFocus`). The bare noun `Nhánh`/`Branch` (former `floatBranch` key, now removed) read as adding a child branch or a branch hull (ADR 0061-node-role). Visible label and accessible name are one wording; no second key for one button. Behaviour (`toggleBranchFocus`, F key, `aria-pressed`) unchanged.

## Amendment (2026-12-10, EU round 3 flow 5: labels on narrow phones)

At <=480px the contextual/floatbar labels are never hidden (GLOSSARY CTA label: seen immediately, ADR 0044). They drop one existing token step (--text-node-sub) and the bar stays one centered row within the viewport (wrapping is allowed only if a future label set cannot fit); every target keeps --control-min. Easy Read keeps its larger scaled label size. This supersedes the earlier <=480px icon-only floatbar wording.
