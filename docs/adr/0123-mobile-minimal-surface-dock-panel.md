# 0123 — Bề mặt mobile tối thiểu: dock một hàng ưu tiên và Ngăn chi tiết không đè dock (PO-M2/M7)

Supersedes the narrow-dock parts of ADR 0058/0104 lát 3 and the two-row
assumptions of ADR 0060 for the expanded dock at ≤480px. Portable core from
the PO decision record (PO-M2, PO-M5, PO-M7):

> **Bề mặt mobile tối thiểu**: mở app luôn ở Bản đồ (Dàn ý không tự hiện),
> header chỉ giữ Mở Thư viện, segmented Bản đồ|Dàn ý, Dễ đọc, ⋯ Xem thêm và
> chỉ báo Đã lưu — mọi nút ≥48px, chữ ≥17px, icon kèm nhãn chữ, không ⋯ trần.
> Dock mobile một hàng ưu tiên (Hoàn tác, Vừa khung, Thu phóng, Ẩn thanh công
> cụ); tràn ở 360px xử lý bằng cắt tên Bản đồ trước, gom nút phụ vào popover
> Thu phóng, cấm cuộn ngang và cắt nút ở mép. **Quy tắc ẩn nâng cao**: tính
> năng tuỳ chọn (Hẹn giờ tập trung, Giọng đọc Chủ đề, Nhắc hạn Việc, WebMCP,
> Trả lời AI, AI ngoài) mặc định tắt và chỉ bật qua toggle trong Ngăn chi
> tiết mục Học và tập trung hoặc qua Trợ lý; trang trí Chủ đề (Biểu tượng/Hình
> dạng/Nhãn màu, Ảnh & liên kết) nằm trong hai nhóm thu gọn mặc định của Ngăn
> chi tiết. Mọi lệnh còn lại (Hiển thị, Tìm lệnh, Trình bày, Khoá, Tập trung,
> File bản đồ, Đồng bộ, Xuất, Chia sẻ, Trợ giúp) gom trong ⋯ Xem thêm. Ngăn
> chi tiết mobile luôn nằm trong viewport phía trên dock; floatbar chỉ hiện
> khi chọn Chủ đề với nhãn chữ đầy đủ, nút "Khác" thay ⋯. Luồng tối thiểu
> cho người mới không quá 3 chạm: mở app thấy Bản đồ → chạm Chủ đề → Thêm
> Chủ đề con/Sửa chữ → Xong → Đã lưu trên máy này. Offline-first,
> localStorage, không thêm backend.

Implementation in this PR (PO-M2 + PO-M7 scope only):

- Expanded narrow (≤480px) dock is one priority row: **Hoàn tác**, **Vừa
  khung**, **Thu phóng** (popover: Phóng to / Thu nhỏ / 100% / Chi tiết tối
  đa, plus Làm lại and Cuộn tới Chủ đề gốc moved here), **Ẩn thanh công cụ**
  (full word label, never the bare `▾`). No second row; no edit/delete
  button ever sits in the dock. Desktop dock unchanged.
- FAB **Trợ lý** is a pill with the word label (Glossary), ≥48px, anchored
  just above the one-row dock; it never intersects the dock box (e2e
  bounding-box check) and hides while the Ngăn chi tiết is open.
- Ngăn chi tiết on ≤899px is a bottom sheet whose bottom edge sits above
  the dock (`100dvh` minus dock clearance), fully inside the viewport, and
  scrolls within that space — every row incl. the last secondary action is
  tappable without scrolling under the dock. While it is open the floatbar
  is hidden instead of half-covered, and the header ⋯ menu renders above
  the sheet.

Deferred to later slices (already decided, not in this PR): PO-M3 regrouping
behind ⋯ (mostly present), PO-M4 hidden advanced toggles, PO-M5 full
360px shrink order, PO-M6 delete/undo confirmation, PO-M8 touch flow count.
