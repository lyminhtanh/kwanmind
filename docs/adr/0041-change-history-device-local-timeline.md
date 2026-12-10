# 0041 — Lịch sử thay đổi: timeline cục bộ theo thiết bị

Status: Accepted (PO, feat/history-panel)

## Decision
1. Snapshot nguyên bản đồ (deep-copy trong `studio.ts`) giữ làm cơ chế lõi — không diff/patch. Trần 60 bước in-RAM; bản lưu localStorage `kwanmind.history.v1:<mapId>` tối đa 60 bước và ~5 MB/Bản đồ, FIFO đá bước cũ nhất nguyên vẹn; `QuotaExceeded` báo người dùng (xem Amendment).
2. Lịch sử là dữ liệu cục bộ theo thiết bị, ngoài File bản đồ và Drive (ADR 0026 lưu thủ công). Đánh đổi riêng tư: nội dung đã xóa còn tối đa 60 bước trên máy — panel có nút Xóa lịch sử bắt buộc.
3. Nhảy tới bước bất kỳ (`jumpToSession`) = đi bằng undo/redo sẵn có, không phá stack, không xác nhận; sửa mới sau khi nhảy mới xóa phần tương lai. Đang khóa: chỉ xem.
4. Panel UI là lõi tải lười bằng dynamic `import()` khi mở lần đầu, không phải package tùy chọn theo ADR 0027. Nhãn bước (Thêm/Sửa chữ/Xóa/Chuyển…) suy từ diff hai snapshot liên tiếp lúc hiển thị, không gắn metadata tại điểm sửa.

## Consequences
Reload vẫn xem/khôi phục được; file xuất không phình, không nhiễm khi import; tốn quota localStorage có trần.

## Amendment (PO, cảnh báo chạm trần)
1. Điểm 1 sửa: bỏ "hạ im lặng xuống chỉ-RAM" — quota fail (`localStorage.setItem` ném) báo một lần/phiên/Bản đồ (toast `histPersistFailed` + banner trong panel), lịch sử tiếp tục trong RAM tới khi người dùng Xuất/Dọn; không tự cắt thêm bước ngoài FIFO đã công bố.
2. Ngưỡng cảnh báo 80%: >=48 bước hoặc >=4MB serialized của Bản đồ hiện tại — dòng trạng thái thường trực trong HistoryPanel + toast một lần/phiên/Bản đồ, không lặp lại tới khi xuống dưới 70%. Trạng thái đã chạm trần (FIFO đá bước cũ) hiển thị trong panel.
3. Trần persisted giữ 60 bước/~5MB mỗi Bản đồ (FIFO nguyên vẹn). Trần in-RAM được phép đặt 120 bước theo từng Bản đồ trong panel (kèm cảnh báo RAM), không ghi vào File bản đồ/Drive; nâng trần lưu bền vững cần ADR riêng (IndexedDB/diff).
4. Xuất tay `StoredHistory` ra file JSON riêng (`kwanmind-history-<Bản đồ>-<ngày>.json`) có xác nhận riêng tư (chứa nội dung đã xóa tới 60 bước); không tự động, không vào File bản đồ/Drive (ADR 0026), chưa hỗ trợ nhập lại.
5. Dọn bớt: nút trong panel cắt còn 30 bước gần nhất (xác nhận một bước), giữ nguyên Bản đồ hiện tại.
6. Consequences bổ sung: panel thành nơi quản lý dung lượng lịch sử (trạng thái trần, dọn bớt, xuất, đặt trần in-RAM); bề mặt rủi ro nội dung đã xóa tăng khi xuất file nên xác nhận bắt buộc. Chưa đo: quota localStorage thực tế theo trình duyệt và thời gian `serializeHistory` với Bản đồ 1.000-5.000 Chủ đề ở trần 120 — quyết định có cần chỉnh ngưỡng 80%/4MB, không quyết định có cảnh báo hay không.

## Amendment 2 (PO plain wording, 2026-12-10)
Chỉ đổi chữ hiển thị phụ chú/nút/toast trong panel Lịch sử thay đổi (bỏ RAM/bước/trần/Dọn/Xuất; dùng "lần sửa" và "lưu ra file"; nút trấn an "Bản đồ không đổi" ngay trên nút). Không đổi ngưỡng 80%/48, trần 60/120, số giữ 30 khi dọn, hay hành vi nút. Title "Lịch sử thay đổi" giữ nguyên.
