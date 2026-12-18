# ADR 0154 — Detail surface: 12 sửa đổi từ audit C

- Trạng thái: Accepted (2026-12-18)
- Nguồn: `C-detail/report.md`, desktop 1440 × 900; phạm vi chỉ gồm inspector/editor, menu ngữ cảnh, dialog Lịch sử, command palette, Trợ lý, Trình bày và Chế độ tập trung.

## Quyết định

1. **Lịch sử thay đổi là modal thật.** Overlay fixed có scrim; focus vào nút Đóng, Tab/Shift+Tab bị giữ trong dialog và focus được trả về Chủ đề/điều khiển mở trước đó. Esc và scrim đóng dialog. Phím tắt toàn cục của Bản đồ tạm ngừng khi modal mở; dock nhường không gian để không chồng hành động.
2. **Phím tắt trong palette đạt tương phản.** `kbd` dùng cặp token nền/chữ đảo ngược trên dòng đang chọn, không giảm opacity; mức tương phản tối thiểu là 4,5:1.
3. **Metadata Trình bày có hàng riêng.** Tên Bản đồ, Bước hiện tại/tổng số và ngữ cảnh Bước không dùng ellipsis; điều khiển và thanh tiến trình xếp dưới metadata.
4. **Header Ngăn chi tiết có scroll clearance.** `scroll-padding-top` và `scroll-margin-top` dùng token `--rail-header-clear`, đủ cho header dính tại cả đầu và cuối vùng cuộn.
5. **Menu ngữ cảnh được nhóm.** Các nhóm Chỉnh sửa, Hiển thị, Trình bày và Hành động nguy hiểm có tiêu đề, đường phân cách và cùng thứ tự điều hướng bàn phím; danh sách lệnh và hành vi lệnh không đổi.
6. **Menu lộ phím tắt ở mép phải.** F2, Del, Tab, Enter và các tổ hợp sao chép/dán/liên kết dùng cùng contract với palette.
7. **Ký hiệu phím tắt theo nền tảng.** Contract dùng `Mod`; renderer hiển thị ⌘ trên Apple và Ctrl trên nền tảng khác, không còn chord kiểu `Ctrl + ⌘ + L`.
8. **Chế độ tập trung giảm chrome.** Minimap luôn ẩn; dock mặc định thu về nút Hiện thanh công cụ có thể focus. Dock chỉ mở lại khi người dùng yêu cầu và minimap vẫn ẩn.
9. **Trợ lý có bộ lọc mục lục.** Ô tìm ngay dưới header lọc tiêu đề VI/EN, bỏ dấu khi tìm, tự mở các mục khớp và có trạng thái không kết quả/Xóa lọc.
10. **Palette rỗng có lối tiếp theo.** Trạng thái rỗng có nút Xóa tìm kiếm, đưa focus về ô nhập và hint Esc để đóng.
11. **Ngăn chi tiết rộng và thoáng hơn.** Mặc định desktop là 360px qua token; padding dư của hàng toggle được bỏ để nhãn WebMCP không bị bóp vào nhiều dòng. Kích thước do người dùng đã lưu vẫn được tôn trọng.
12. **Ghi chú người trình bày là panel có lối đóng.** Panel có tiêu đề Ghi chú và nút Đóng; desktop reserve cột bên phải của stage, màn hẹp reserve vùng đáy để không đè Chủ đề.

## Ràng buộc kỹ thuật

- Màu, kích thước, khoảng cách, bán kính và layer dùng semantic/component token trong `src/app/tokens.css`; component không thêm giá trị màu/kích thước cứng.
- VI/EN nằm trong các string slice và giữ đồng bộ.
- Contract phím tắt thuần nằm trong `src/lib/command-shortcuts.ts`, có unit test; hành vi UI có `e2e/detail-audit.spec.ts`.
- Không đổi MapState, File bản đồ, dữ liệu Lịch sử, phạm vi Trình bày hay semantics các lệnh.

## ADR liên quan được amend

- ADR 0041: chỉ amend hình thức modal của panel Lịch sử; dữ liệu và khôi phục giữ nguyên.
- ADR 0049 và ADR 0076: nhóm/tiêu đề và shortcut được bổ sung cho cùng `NodeActionsMenu`.
- ADR 0063: bổ sung chiều rộng mặc định và scroll clearance; thứ tự các nhóm nội dung giữ nguyên.
- ADR 0087: metadata và Ghi chú người trình bày được bố trí lại; frozen walk và scope giữ nguyên.
- ADR 0094: Chế độ tập trung được thêm vào visibility gate của minimap.
