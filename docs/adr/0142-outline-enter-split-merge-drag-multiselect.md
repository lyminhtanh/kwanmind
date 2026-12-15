# Dàn ý: Enter tách tại con trỏ, Alt+Enter tách, Backspace gộp đầu ô, kéo ngang đổi cấp, chọn nhiều dòng

Status: accepted, implemented (feat/outline-keys-b)

Supersedes the Enter sentence of ADR 0048 only:

> | Enter (đang sửa) | Commit draft → `addSibling` → sửa ngay node mới cùng cấp |

All other ADR 0048/0049 contract rows (Tab/Shift+Tab, Esc cancel, IME guard,
grip reorder, filtered/locked gates, commit()/Undo) stay in force.

## Decision (owner ruling accepting PO-O1..O11, dropping PO verdicts)

- **Enter in the Dàn ý edit cell splits at the caret**: text before the caret
  stays on the current topic, text after becomes the next sibling topic and
  editing continues in it with the caret at its start. **Alt+Enter does the
  same** (already present, now identical). Ctrl/⌘+Enter still finishes.
- **Backspace at caret position 0** merges the current row into the previous
  *sibling* row (text appended, one space inserted when both sides are
  non-empty and neither already has one), deletes the current leaf row, and
  resumes editing the previous row with the caret at the junction — one
  `commit()` → one Undo. No-op at the first sibling, on the Chủ đề gốc, while
  filtered, while locked, or while IME is composing. A row with children is
  not merged (no data loss).
- **Horizontal drag on a Dàn ý row** (≥56px) indents (drag right) / outdents
  (drag left) one level, reusing the existing indent/outdent pure rules.
  Tab/Shift+Tab and the labelled buttons keep working; the ⋮⋮ grip reorder
  is untouched and excluded from the gesture.
- **Shift+↑/↓ multi-row selection** in the Dàn ý: extends a range in DOM row
  order from the anchor row; a batch bar offers delete and mark-done for the
  whole selection, each as ONE `commit()`/Undo step. Plain click clears it.

## Shape

Pure rules in `src/lib/mindmap.ts` (`splitTopicAt`, `mergeOutlineWithPrevious`,
`setDoneForTopics`) with unit tests; `OutlineView` only forwards key/gesture
events through host callbacks wired to `commit()` in `mindmap-studio.tsx`
(portable core + adapters). VI+EN strings move together in `strings.ts`.
Default view stays Bản đồ. Updating the ADR 0048 Enter sentence is the only
superseded scope; the canvas key contract (ADR 0072) is unchanged.
