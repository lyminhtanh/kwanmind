export function Shortcuts() {
  return (
    <section className="km-keys" aria-label="Phím tắt">
      <h2>Phím tắt và cử chỉ</h2>
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th>Thao tác</th>
              <th>Bàn phím / chuột</th>
              <th>Cảm ứng</th>
              <th>Nguồn</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>Thêm chủ đề con</td><td><kbd>Tab</kbd></td><td>Chạm đúp vùng trống</td><td>SimpleMind</td></tr>
            <tr><td>Thêm cùng cấp</td><td><kbd>Enter</kbd></td><td>Nút ＋ Cùng cấp</td><td>SimpleMind</td></tr>
            <tr><td>Sửa chữ</td><td>Nhấp đúp</td><td>Chạm đúp</td><td>SimpleMind</td></tr>
            <tr><td>Thoát sửa</td><td><kbd>Esc</kbd>, <kbd>⌘</kbd>/<kbd>Ctrl</kbd>+<kbd>Enter</kbd></td><td>Chạm ra ngoài</td><td>Esc, ⌘+Enter: SimpleMind. Ctrl+Enter: Kwanmind</td></tr>
            <tr><td>Tách chủ đề tại con trỏ</td><td><kbd>Shift</kbd>+<kbd>Tab</kbd> khi đang sửa</td><td>–</td><td>SimpleMind</td></tr>
            <tr><td>Cross-link</td><td><kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>L</kbd> hoặc nút ↔</td><td>Nút ↔</td><td>SimpleMind</td></tr>
            <tr><td>Hoàn tác, làm lại</td><td><kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>Z</kbd>, thêm <kbd>Shift</kbd> để làm lại</td><td>Nút ↶ ↷</td><td>Kwanmind</td></tr>
            <tr><td>Xóa</td><td><kbd>Del</kbd></td><td>Nút Xóa</td><td>SimpleMind</td></tr>
            <tr><td>Chọn cả nhánh</td><td><kbd>Shift</kbd>+nhấp</td><td>–</td><td>SimpleMind</td></tr>
            <tr><td>Chọn nhiều</td><td><kbd>Ctrl</kbd>/<kbd>⌘</kbd>+nhấp</td><td>–</td><td>SimpleMind</td></tr>
            <tr><td>Đổi cha</td><td colSpan={2}>Kéo chủ đề thả lên chủ đề cha mới</td><td>SimpleMind</td></tr>
          </tbody>
        </table>
      </div>
      <p className="src">
        Chưa mô phỏng ở bản này: kéo quét chọn, pinch zoom và kéo hai ngón. Hành vi còn lại theo mẫu đính kèm của Kwanmind và tài liệu SimpleMind.
      </p>
    </section>
  );
}
