import type { UiLang } from "./strings";
import { KEY_CONTRACT } from "@/lib/key-contract";

const ROWS: {
  op: [string, string];
  keys: [string, string];
  touch: [string, string];
}[] = [
  { op: ["Thêm Chủ đề con (khi không sửa)", "Add a child topic (when not editing)"], keys: ["Tab khi không đang sửa", "Tab when not editing"], touch: ["Chạm đúp vùng trống", "Double-tap empty space"] },
  { op: ["Thêm dòng ngang hàng (khi không sửa)", "Add a sibling (when not editing)"], keys: ["Enter khi không đang sửa", "Enter when not editing"], touch: ["Nút ＋ Thêm dòng ngang hàng", "＋ Add same-level topic button"] },
  { op: ["Sửa chữ", "Edit text"], keys: ["Nhấp đúp hoặc F2 khi không sửa", "Double-click or F2 when not editing"], touch: ["Chạm đúp", "Double-tap"] },
  { op: ["Điều hướng cây bằng phím (khi không sửa)", "Keyboard tree navigation (when not editing)"], keys: ["← lên cha · → xuống con đầu · ↑/↓ anh em", "← parent · → first child · ↑/↓ sibling"], touch: ["Chạm vào Chủ đề", "Tap a topic"] },
  ...KEY_CONTRACT.map((r) => ({ op: r.op, keys: r.keys, touch: r.touch })),
  { op: ["Sao chép / Dán Chủ đề", "Copy / paste topic"], keys: ["Ctrl/⌘+C, Ctrl/⌘+V dán cùng cấp, Ctrl/⌘+Shift+V dán làm con (ở gốc hai phím như nhau; khi không sửa chữ)", "Ctrl/⌘+C, Ctrl/⌘+V paste as sibling, Ctrl/⌘+Shift+V paste as child (same at the root; when not editing text)"], touch: ["Menu Chủ đề → Sao chép Chủ đề; menu vùng trống → Dán Chủ đề", "Topic menu → Copy topic; empty-canvas menu → Paste topic"] },
  { op: ["Liên kết chéo", "Cross-link"], keys: ["Ctrl/⌘+L hoặc nút ↔", "Ctrl/⌘+L or the ↔ button"], touch: ["Nút ↔", "↔ button"] },
  { op: ["Hoàn tác, làm lại", "Undo, redo"], keys: ["Ctrl/⌘+Z, thêm Shift để làm lại", "Ctrl/⌘+Z, add Shift to redo"], touch: ["Nút ↶ ↷", "↶ ↷ buttons"] },
  { op: ["Xóa", "Delete"], keys: ["Del", "Del"], touch: ["Nút Xóa", "Delete button"] },
  { op: ["Chọn cả Nhánh", "Select whole branch"], keys: ["Shift+nhấp", "Shift+click"], touch: ["–", "–"] },
  { op: ["Quét chọn nhiều Chủ đề", "Lasso-select topics"], keys: ["Chuột: kéo trên vùng trống (giữ Shift hoặc Ctrl/⌘ để cộng chọn, Esc hủy)", "Mouse: drag over empty space (hold Shift or Ctrl/⌘ to add, Esc cancels)"], touch: ["Vuốt vùng trống là pan — chọn nhiều bằng nút ⋯ “Chọn nhiều”", "Swipe empty space pans — select several via ⋯ “Select several”"] },
  { op: ["Chọn nhiều", "Select several"], keys: ["Ctrl/⌘+nhấp", "Ctrl/⌘+click"], touch: ["–", "–"] },
  { op: ["Đổi cha", "Change parent"], keys: ["Kéo Chủ đề thả lên Chủ đề cha mới", "Drag a topic onto its new parent"], touch: ["Kéo Chủ đề thả lên Chủ đề cha mới", "Drag a topic onto its new parent"] },
  { op: ["Đổi bố cục", "Change layout"], keys: ["Popover Hiển thị → Bố cục", "Display popover → Layout"], touch: ["⋯/Hiển thị → Bố cục", "⋯/Display → Layout"] },
  { op: ["Thu phóng", "Zoom"], keys: ["Ctrl/⌘ + cuộn chuột trên canvas", "Ctrl/⌘ + scroll over the canvas"], touch: ["Hai ngón trên canvas: mở để phóng to, chụm để thu nhỏ", "Two fingers on the canvas: spread to zoom in, pinch to zoom out"] },
  { op: ["Mở bảng lệnh", "Open command palette"], keys: ["⌘K / Ctrl+K", "⌘K / Ctrl+K"], touch: ["⋯ → Tìm lệnh", "⋯ → Find command"] },
  { op: ["Điều hướng bảng lệnh", "Command palette navigation"], keys: ["↑ ↓ chọn · Enter chạy · Esc đóng", "↑ ↓ select · Enter run · Esc close"], touch: ["Chạm lệnh trực tiếp", "Tap a command directly"] },
  { op: ["Tìm và thay thế", "Find and replace"], keys: ["Ctrl/⌘+F mở Tìm/thay · Ctrl/⌘+H mở thẳng hàng Thay (khi không đang gõ trong ô nhập)", "Ctrl/⌘+F opens Find & Replace · Ctrl/⌘+H opens straight on the Replace row (when not typing in a field)"], touch: ["⋯ → Tìm và thay thế…", "⋯ → Find and replace…"] },
  { op: ["Nhánh tập trung (mờ các nhánh khác)", "Branch focus (dims other branches)"], keys: ["F (khi không sửa chữ) hoặc Ctrl/⌘+. trên Chủ đề đang chọn; hoặc Alt+nhấp đúp vào Chủ đề để bật/tắt Nhánh tập trung của Chủ đề đó", "F (when not editing) or Ctrl/⌘+. on the selected topic; or Alt+double-click a topic to toggle Branch focus for that topic"], touch: ["Nút ◎ Nhánh tập trung", "◎ Branch focus button"] },
  { op: ["Chế độ tập trung (ẩn giao diện)", "Focus mode (hides the UI)"], keys: ["⋯ → Chế độ tập trung", "⋯ → Focus mode"], touch: ["⋯ → Chế độ tập trung", "⋯ → Focus mode"] },
  { op: ["Hẹn giờ tập trung (Pomodoro)", "Focus timer"], keys: ["Ngăn chi tiết → Học và tập trung → Hẹn giờ tập trung", "Side panel → Study & Focus → Focus timer"], touch: ["Ngăn chi tiết → Học và tập trung → Hẹn giờ tập trung", "Side panel → Study & Focus → Focus timer"] },
  { op: ["Mở Trợ giúp", "Open Help"], keys: ["?", "?"], touch: ["⋯ → Trợ giúp", "⋯ → Help"] },
];

const OUTLINE_ROWS: typeof ROWS = [
  { op: ["Dàn ý: sửa chữ", "Outline: edit text"], keys: ["Chạm đúp / chạm lần 2, hoặc F2/Enter khi hàng chọn", "Double-click / second tap, or F2/Enter on the selected row"], touch: ["Chạm đúp vào chữ", "Double-tap the text"] },
  ...KEY_CONTRACT.filter((r) => r.surface !== "map").map((r) => ({ op: [`Dàn ý: ${r.op[0]}`, `Outline: ${r.op[1]}`] as [string, string], keys: r.keys, touch: r.touch })),
  { op: ["Dàn ý: sắp xếp", "Outline: reorder"], keys: ["Kéo tay cầm ⋮⋮ thả lên hàng khác", "Drag the ⋮⋮ grip onto another row"], touch: ["Kéo tay cầm ⋮⋮ (chạm)", "Drag the ⋮⋮ grip (touch)"] },
  { op: ["Dàn ý: tới Bản đồ", "Outline: jump to Map"], keys: ["Nút ⤢ Bản đồ trên hàng", "⤢ Map button on the row"], touch: ["Nút ⤢ Bản đồ", "⤢ Map button"] },
];

const CAPTION: Record<UiLang, [string, string, string]> = {
  vi: ["Phím tắt và cử chỉ", "Thao tác", "Bàn phím / chuột"],
  en: ["Shortcuts and gestures", "Action", "Keyboard / mouse"],
};

export function Shortcuts({ ui }: { ui: UiLang }) {
  const i = ui === "en" ? 1 : 0;
  const [title, opHead, keysHead] = CAPTION[ui];
  return (
    <>
    <section className="km-keys" aria-label={title}>
      <h2>{title}</h2>
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th>{opHead}</th>
              <th>{keysHead}</th>
              <th>{ui === "en" ? "Touch" : "Cảm ứng"}</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.op[0]}>
                <td>{r.op[i]}</td>
                <td>{r.keys[i]}</td>
                <td>{r.touch[i]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
    <section className="km-keys" aria-label={ui === "en" ? "Outline shortcuts" : "Phím tắt Dàn ý"}>
      <h2>{ui === "en" ? "Outline (Dàn ý)" : "Dàn ý"}</h2>
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead><tr><th>{opHead}</th><th>{keysHead}</th><th>{ui === "en" ? "Touch" : "Cảm ứng"}</th></tr></thead>
          <tbody>{OUTLINE_ROWS.map((r) => (<tr key={r.op[0]}><td>{r.op[i]}</td><td>{r.keys[i]}</td><td>{r.touch[i]}</td></tr>))}</tbody>
        </table>
      </div>
    </section>
    </>
  );
}
