// ADR 0072: single source for editing key semantics. Shortcuts.tsx renders
// its editing rows from this table; guide passages are checked against it
// (passages.test.mjs) and must never hand-state key behaviour independently.
export type KeySurface = "map" | "outline";
export interface KeyContractRow {
  id: string;
  key: string;
  state: "editing" | "not-editing";
  surface?: KeySurface; // absent = both surfaces
  op: [string, string]; // [vi, en]
  keys: [string, string];
  touch: [string, string];
}
export const KEY_CONTRACT: KeyContractRow[] = [
  { id: "enter-editing", key: "Enter", state: "editing", op: ["Dòng mới ngang hàng khi đang sửa", "New sibling while editing"], keys: ["Enter khi đang sửa", "Enter while editing"], touch: ["Nút ＋ Thêm dòng ngang hàng", "＋ Add same-level topic button"] },
  { id: "enter-filtered", key: "Enter", state: "editing", surface: "outline", op: ["Dàn ý (đang lọc): xong", "Outline (filtered): finish"], keys: ["Enter khi đang sửa ở Dàn ý đang lọc = xong (ngoại lệ duy nhất)", "Enter while editing in a filtered Outline = finish (the one exception)"], touch: ["Chạm ra ngoài", "Tap outside"] },
  { id: "ctrl-enter-editing", key: "Ctrl/⌘+Enter", state: "editing", op: ["Xong (lưu chữ) khi đang sửa", "Finish (keep text) while editing"], keys: ["Ctrl/⌘+Enter khi đang sửa", "Ctrl/⌘+Enter while editing"], touch: ["Chạm ra ngoài", "Tap outside"] },
  { id: "esc-editing", key: "Esc", state: "editing", op: ["Hủy sửa, giữ chữ cũ", "Cancel edit, keep previous text"], keys: ["Esc khi đang sửa = hủy, giữ chữ cũ", "Esc while editing = cancel, keep previous text"], touch: ["–", "–"] },
  { id: "tab-editing", key: "Tab", state: "editing", op: ["Thụt cấp Chủ đề đang sửa", "Indent the topic being edited"], keys: ["Tab khi đang sửa (không có anh trước = chỉ lưu chữ)", "Tab while editing (no preceding sibling = text only)"], touch: ["Nút ↪ Thụt cấp", "↪ Indent button"] },
  { id: "shift-tab-editing", key: "Shift+Tab", state: "editing", op: ["Lùi cấp Chủ đề đang sửa", "Outdent the topic being edited"], keys: ["Shift+Tab khi đang sửa (ở gốc = chỉ lưu chữ)", "Shift+Tab while editing (at root = text only)"], touch: ["Nút ↩ Lùi cấp", "↩ Outdent button"] },
  { id: "alt-enter-split", key: "Alt+Enter", state: "editing", op: ["Tách Chủ đề tại con trỏ", "Split topic at cursor"], keys: ["Alt+Enter khi đang sửa", "Alt+Enter while editing"], touch: ["–", "–"] },
  { id: "blur-editing", key: "Blur", state: "editing", op: ["Xong (lưu chữ) khi rời ô sửa", "Finish (keep text) on blur"], keys: ["Bấm/chạm ra ngoài khi đang sửa", "Click/tap outside while editing"], touch: ["Chạm ra ngoài", "Tap outside"] },
  { id: "arrow-down-outline", key: "ArrowDown", state: "not-editing", surface: "outline", op: ["Dán ý: chọn hàng kế dưới (không quấn cuối danh sách)", "Outline: select the next row down (no wrap at the end)"], keys: ["ArrowDown khi không đang sửa ở Dàn ý = chọn hàng kế dưới", "ArrowDown while not editing in the Outline = select the next row down"], touch: ["Chạm hàng", "Tap a row"] },
  { id: "arrow-up-outline", key: "ArrowUp", state: "not-editing", surface: "outline", op: ["Dàn ý: chọn hàng kế trên (không quấn đầu danh sách)", "Outline: select the previous row up (no wrap at the start)"], keys: ["ArrowUp khi không đang sửa ở Dàn ý = chọn hàng kế trên", "ArrowUp while not editing in the Outline = select the previous row up"], touch: ["Chạm hàng", "Tap a row"] },
];
export const editingRows = () => KEY_CONTRACT.map((r) => ({ op: r.op, keys: r.keys, touch: r.touch }));
export const contractRow = (id: string) => KEY_CONTRACT.find((r) => r.id === id);
// ADR 0072 §4 in-editor hints (VI verbatim from the ADR; EN equivalent).
export const MAP_EDIT_HINT_VI = "Enter: dòng mới ngang hàng · Esc: hủy, giữ chữ cũ · Ctrl/⌘+Enter: xong · Tab: thụt cấp · Shift+Tab: lùi cấp · Alt+Enter: tách chủ đề tại con trỏ";
export const MAP_EDIT_HINT_EN = "Enter: new sibling · Esc: cancel, keep previous text · Ctrl/⌘+Enter: finish · Tab: indent · Shift+Tab: outdent · Alt+Enter: split topic at cursor";
export const OUTLINE_EDIT_HINT_VI = "Enter: dòng mới ngang hàng · Esc: hủy, giữ chữ cũ · Ctrl/⌘+Enter: xong · Tab: thụt cấp · Shift+Tab: lùi cấp · Alt+Enter: tách chủ đề tại con trỏ";
export const OUTLINE_EDIT_HINT_EN = "Enter: new sibling · Esc: cancel, keep previous text · Ctrl/⌘+Enter: finish · Tab: indent · Shift+Tab: outdent · Alt+Enter: split topic at cursor";
export const OUTLINE_FILTERED_EDIT_HINT_VI = "Đang lọc: Enter = xong";
export const OUTLINE_FILTERED_EDIT_HINT_EN = "Filtered: Enter = finish";
