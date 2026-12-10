# ADR 0064: Panel File bản đồ chia theo card theo luồng — Paste JSON thu gọn, Reset sample có xác nhận

Status: accepted (PO redesign panel Cloud/Nhập & Xuất; implemented; nhãn card + dòng liên kết amended theo PO lần 17). Nguồn: PO đối chiếu `JsonPanel.tsx` thật trên `origin/main@1fd90ac` (năm đoạn `km-hint` dài chèn giữa các hàng nút, 4 luồng trộn một khối phẳng, Reset sample ngang hàng Copy không confirm, textarea 8 dòng luôn mở, 2 cảnh báo riêng tư xếp chồng). Chỉ quyết định trình bày/thứ tự; không supersede ADR nào. File tên phân biệt với các ADR trùng số trong repo.

## Context

Panel cũ: Import/Export/Copy/Reset/File → Cloud/Drive → OPML → Share/Publish → textarea 8 dòng, cùng một cấp thị giác, không card/tiêu đề nhóm; năm hint dài (`driveDesktopHint`, `cloudUnsupported`, `opmlLossy`, `sharePrivacy`, `publishPrivacy`) thành wall of text. `resetSampleMap` thay toàn bộ bản đồ bằng mẫu, không confirm, là nút thường cạnh Copy/Export — dễ chạm nhầm mất dữ liệu. Link chia sẻ và trang xuất bản là hai rủi ro riêng tư khác nhau (ADR 0037 vs 0043/0044) nhưng cảnh báo hiện xếp chồng.

## Decision

1. **Bốn card theo luồng, đúng thứ tự công việc:** "File và dán JSON" → "Đồng bộ mây" → "Trao đổi định dạng (OPML)" → "Chia sẻ và xuất bản". Mở panel chủ yếu để lưu/mở nhanh; chia sẻ là hành động chủ đích có cảnh báo, đặt cuối. EN: "File & paste JSON" / "Cloud sync" / "Exchange format (OPML)" / "Share & Publish". Nguyên tắc: VI dùng "và" không "&" ("Cloud" không phải term VI — glossary dùng "mây"); EN giữ "&" chuẩn Anh, bỏ khi là cụm cố định như "Cloud sync". Thuật ngữ giữ nguyên chỉ gồm tên riêng/định dạng: JSON, OPML, Google Drive. Khi đã liên kết file mây, hiện dòng trạng thái nhấn mạnh "Đang liên kết: {tên file} · Đã lưu lên mây" (EN "Linked: {file} · Saved to cloud"; trạng thái bẩn "Chưa lưu lên mây" giữ cùng dòng) — trả lời tường minh nút Lưu trỏ vào file nào, không lặp hướng dẫn Drive. Chưa hứa giờ lưu lần cuối: chưa có timestamp `savedAt`; thêm giờ là ticket dữ liệu riêng.
2. **Mỗi hướng dẫn tối đa một câu** (bảng chữ rút gọn VI/EN đưa vào PR): `driveDesktopHint` → "Máy tính: lưu thẳng vào thư mục Drive. Android: tải xuống thư mục Drive rồi mở lại."; `cloudUnsupported` → "Trình duyệt này không giữ liên kết file — hãy tải xuống thư mục mây."; `opmlLossy` → "OPML chỉ giữ phân cấp, chữ và Định nghĩa — mất checkbox, Tiến độ, icon, link chéo." (cảnh báo mất dữ liệu ở lại trong card OPML). Card Cloud chỉ hiện một câu khi chưa liên kết: hint Drive khi hỗ trợ FSA, câu unsupported thay thế khi không hỗ trợ; đã liên kết không lặp hướng dẫn.
3. **Cảnh báo riêng tư gắn đúng hành động trong card Chia sẻ:** `sharePrivacy` rút gọn ("Ai có link đều xem được toàn bộ chữ. Không hết hạn, không thu hồi.") ngay dưới nút tạo liên kết; nút xuất trang chỉ-đọc (.html) không thêm cảnh báo (ADR 0043: file do chủ sở hữu chủ động trao); `publishPrivacy` rút gọn ("Trang chứa toàn bộ chữ và ảnh nhúng. Ai nhận file cũng đăng lại được.") ngay dưới nút xuất bản. Xóa xếp chồng hai đoạn. Nội dung giữ nguyên ý theo ADR 0037/0044, chỉ rút ngắn.
4. **Paste JSON thu gọn collapsible:** nút "Dán JSON thủ công ▾" mặc định đóng (0 dòng thay vì 8); mở mới hiện textarea, placeholder giữ nguyên. Import/Export/Copy thao tác trên `ioText` kể cả khi ô đóng (Export/Copy/mở từ file hay tạo link đều tự mở ô để thấy kết quả).
5. **Reset sample tách riêng cuối Card 1:** sau đường kẻ + nhãn nhỏ "Khởi tạo lại", nút muted "Bắt đầu lại từ bản mẫu" (đổi nhãn từ "Về bản mẫu" để nói rõ thay toàn bộ); **bắt buộc xác nhận** trước khi thay: "Thay toàn bộ Bản đồ hiện tại bằng bản mẫu? Sửa đổi chưa lưu sẽ mất." + [Thay bằng bản mẫu] [Hủy]. Đây là thay đổi hành vi duy nhất của đợt này.

## Không đổi

ADR 0006/0012 (explicit save, last-save-wins), 0026 (Drive backend), 0029 (OPML ngoài format gốc), 0037 (link fragment, không hết hạn/thu hồi), 0043/0044 (share-view vs publish) — ADR này chỉ quyết định trình bày/thứ tự, không đụng semantics lưu trữ/chia sẻ. Nhãn nút (`imp/exp/cp/saveToCloud/saveToDrive/exportOpml/importOpml/shareLink/sharePage/publishPage`), placeholder textarea, thông báo lỗi/thành công và trạng thái mây giữ nguyên. Logic 3 trạng thái Cloud (đã liên kết / chưa liên kết + FSA / chưa liên kết không FSA) giữ nguyên.

## Hệ quả chấp nhận

Thêm một bước xác nhận cho Reset sample (hành vi mới, lý do mất dữ liệu thật); nhãn nút giữ nguyên để không phá thói quen hiện có.
