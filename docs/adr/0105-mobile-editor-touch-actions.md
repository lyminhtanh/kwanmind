# 0105 — Mobile inline editor: touch actions instead of a keyboard hint block

Status: accepted (2026-12-11)

## Context

On a phone, while editing a Chủ đề on the Bản đồ (or in the Dàn ý), the
editor showed a small Done/Cancel pair plus a multi-line keyboard hint
("Enter: new sibling · Esc: cancel … Ctrl/⌘+Enter: finish · Tab: …").
Phones have none of those keys, so the text only inflated the editor.

## Decision

- Inside the open editor, the hint block is gone. The action row is:
  **Thêm Chủ đề con**, **Thêm Chủ đề cùng cấp** (hidden for the Chủ đề gốc),
  **Xong**, **Hủy** — each a touch target of at least `--control-min`.
  Add buttons save the draft being typed, create the Chủ đề con / cùng cấp,
  and open the editor on the new Chủ đề (the existing
  `commitAndAddChildSession` / `commitAndAddSiblingSession` rules; the Dàn ý
  uses its `onAddChild` / `onAddSibling` host callbacks).
- Guidance is one short sentence in the existing outside-the-editor toast
  (`hintEdit` smartchip): "Bấm Thêm để tạo tiếp, Xong để kết thúc."
- Desktop shortcuts are unchanged (Enter, Ctrl/⌘+Enter, Esc, Tab,
  Shift+Tab, Alt+Enter), in both views. In the Dàn ý the add buttons are
  hidden while filtered, like the other structural ops (ADR 0049).

The same action row renders on desktop too, so there is one editor shape
everywhere; it does not displace the shortcuts, which still work.
