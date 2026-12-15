# Audit C — Spec PO-O1…PO-O11 (code/test evidence only, no server)

Branch HEAD `11d6058` (#556) + merges #557/#558. Method: read spec at (link removed) (ứng dụng tham chiếu spec-outline-ui.md), inspected OutlineView/mindmap/studio wiring and unit+e2e tests. No server run, no code edits.

## Per-item verdicts

| Item | Verdict | Severity | Evidence |
|---|---|---|---|
| O1 SR labels | PASS | — | `OutlineView.tsx:162-170` `srLabel` builds `Mức {level}, Chủ đề {path}: {text}` via `outlinePositionPath`, appends done/due/extras; applied at `:385` (editor), `:436` (row span), `:219` (checkbox). Unit: `mindmap.test.mjs:1494` "outlinePositionPath gives dotted SR path 1.2.1 (PO-O1/ADR 0144)". Strings VI/EN: `strings.ts:40` / EN counterpart. |
| O2/O11 split/merge/Enter | PASS | — | Pure: `mindmap.ts:254-255 splitTopicAt`, `:272-273 mergeOutlineWithPrevious`. Editor: `OutlineView.tsx:399-409` Enter **and** Alt+Enter fall through same branch (Ctrl/Cmd+Enter finishes `:397`, filtered Enter finishes `:398`); `:410-418` Backspace at caret 0 merges. Studio wiring single `commit()`: `mindmap-studio.tsx:5357-5358`. Unit: `mindmap.test.mjs:1507,1519`. E2E: `e2e/mindmap.spec.ts:76` "outline ADR0143: Enter splits at caret, Backspace at start merges…" + Alt+Enter test at `:110` approx. ADR 0143 supersedes ADR 0048 Enter contract. |
| O3 Định nghĩa toggle default OFF | PASS (minor gap) | Low | `OutlineView.tsx:136` initial state reads localStorage `=== "1"`, else `false`; toggle `:176` `aria-pressed`; preview `:171-175` gated by `showDefs`. Gap: preview renders full definition text (`{d}` untruncated at `:174`) — spec story 5 says "một dòng Định nghĩa rút gọn"; no unit/e2e asserting OFF-by-default or truncation found. |
| O4 inline image + missing blob | PASS | — | `OutlineView.tsx:229-234` `imageThumb`: present → `<img class=km-ol-thumb>`, missing → labelled placeholder span with `imageMissingLabel` (VI "Ảnh ở trên máy khác", `strings.ts:9`), row never dropped. Wired from studio media store `mindmap-studio.tsx:5408 imageUrls={imageUrls}`. Pure state fn `outline-export.ts:37` approx (`outlineImageState` none/present/missing-blob). Unit: `outline-export.test.mjs:37` "outline image state: none / present / missing blob". No e2e for thumbnail rendering. |
| O5 filter unchanged | PASS | — | Retained: `OutlineView.tsx:192,203,556,566-569` `onlyUnfinished` path via `flattenOutline(displayMap,maxLevel,onlyUnfinished)`, filtered hint shown; label `strings.ts:9` "Chỉ việc chưa xong". Unit: `mindmap.test.mjs:177` "flattenOutline respects only-unfinished", `:261` search respects only-unfinished; e2e `:825`. No rewrite of filter logic in batch diff. |
| O6 indicators | PASS (minor gap) | Low | `OutlineView.tsx:144-161` `extras()`: glyphs ▤/▣/⎘ with `aria-label`/`title` joining full words (có Định nghĩa/có ảnh/có file đính kèm), text label shown when row active/selected/editing (`:159-160`); SR label also carries extras (`:168`). Pure fn unit: `mindmap.test.mjs:1501` "outlineExtraKinds flags def/image/attachment/link by presence, missing blob still counts (PO-O6)". Gap: link kind excluded from glyph row (`:155 filter k!=="link"`) — spec story 9 lists liên kết among indicated contents; link only surfaces via SR label + separate `linkIcon`. |
| O7 fold in outline | PASS | — | `OutlineView.tsx:309-317` `branchToggle` button with `aria-expanded`, Thu gọn/Mở rộng Nhánh labels (`strings.ts:40`); `:138-143` collapsed set + delegates to `onToggleBranch`; studio commits `setCollapsed` `mindmap-studio.tsx:5346`. Render hides children `:543-549`. Note dual source: local `collapsedBranches` fallback when host callback absent. |
| O8 drag level | GAP | Medium | `OutlineView.tsx:268-286` `rowDragLevel`: pointer-up, `\|dx\|>=56` → right=`onIndent`, left=`onOutdent` (studio `:5366-5367` via `outlineIndent/OutdentParentId`+`moveTopic`, single commit). No live drag feedback/preview during move, threshold magic number, and **no test** (unit or e2e) exercises horizontal row drag — grep for drag-level in `mindmap.test.mjs`/`e2e/mindmap.spec.ts` finds none. Adjacent grip DnD reorder is separate (`:330-350`). Touch scroll conflict unaddressed in code. |
| O9 multi-select + one Undo | PASS (evidence gap) | Low-Med | `OutlineView.tsx:441-456` Shift+↑/↓ over actually-displayed `[data-outline-row]` DOM rows (hidden filtered/collapsed rows absent by construction), anchor-based range; bar `:478-483` batch done/delete; studio applies one `commit(removeTopics/setDoneForTopics)` `mindmap-studio.tsx:5359-5360` → single Undo step structurally. Unit: `mindmap.test.mjs:1527` "ADR0143 setDoneForTopics batches done". E2E `:76` asserts multibar appears. Gap: no e2e asserting one-Undo restores whole batch, and no test for anchor reversal (Shift+↑ after ↓). |
| O10 outline PDF options | PASS | — | `OutlineView.tsx:220-228` export bar with Kèm Định nghĩa / Kèm Nhãn màu checkboxes default off, calls `onExportOutlinePdf`; studio `mindmap-studio.tsx:2875-2889` dynamically imports `buildOutlinePdf(displayMap,{includeDef,includeColor…})`, downloads `-dan-y.pdf`; pure builder `outline-export.ts:28-50 buildOutlineLines` (opt-in only, collapsed/over-cap excluded via `flattenOutline`). Unit: `outline-export.test.mjs:8,25`. No e2e download test. Map PDF untouched in batch. |

## Forbidden-name grep

Case-insensitive grep for the forbidden reference-app name across the batch diff (`git diff bc28966..HEAD`, ADR scrub commit `840e293` included) and across current batch files (ADRs 0142/0143/0144, OutlineView, mindmap-studio, strings, export libs, tests): **zero hits**. (One historical ADR filename in an intermediate commit carried the name and was scrubbed/renumbered — `840e293` "docs(adr): scrub reference app name from ADR 0142"; current tree clean.)

## Score: 8/10

Core behaviour for O1,O2/O3,O4,O5,O6,O7,O9,O10,O11 is implemented through existing `commit()` with pure-rule unit tests and one covering e2e; deduction is for O8 (no test, no feedback) and evidence/truncation/link-glyph minors, plus absent e2e for O4/O10/O9-undo.

## Exact blockers to 10/10

1. **O8 (Medium):** add e2e for horizontal row drag (right→indent, left→outdent, sub-threshold→no-op) and visible in-drag level feedback; address touch-scroll conflict.
2. **O6 (Low):** render link indicator glyph in extras row (currently filtered out at `OutlineView.tsx:155`), or amend spec story 9.
3. **O3 (Low):** truncate/clamp definition preview to one shortened line per spec story 5; add test asserting default-OFF on first load.
4. **O9 (Low-Med):** add e2e proving batch delete/done is exactly one Undo, plus anchor-reversal case.
5. **O4/O10 (Low):** add e2e smoke: thumbnail vs missing-blob placeholder in outline; PDF export with def/color toggles produces download.
