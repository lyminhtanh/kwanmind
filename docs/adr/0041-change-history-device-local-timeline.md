# 0041 — Lịch sử thay đổi: timeline cục bộ theo thiết bị

Status: Accepted (PO, feat/history-panel)

## Decision
1. Snapshot nguyên bản đồ (deep-copy trong `studio.ts`) giữ làm cơ chế lõi — không diff/patch. Trần 60 bước in-RAM; bản lưu localStorage `kwanmind.history.v1:<mapId>` tối đa 60 bước và ~5 MB/Bản đồ, FIFO đá bước cũ nhất nguyên vẹn; `QuotaExceeded` hạ im lặng xuống chỉ-RAM.
2. Lịch sử là dữ liệu cục bộ theo thiết bị, ngoài File bản đồ và Drive (ADR 0026 lưu thủ công). Đánh đổi riêng tư: nội dung đã xóa còn tối đa 60 bước trên máy — panel có nút Xóa lịch sử bắt buộc.
3. Nhảy tới bước bất kỳ (`jumpToSession`) = đi bằng undo/redo sẵn có, không phá stack, không xác nhận; sửa mới sau khi nhảy mới xóa phần tương lai. Đang khóa: chỉ xem.
4. Panel UI là lõi tải lười bằng dynamic `import()` khi mở lần đầu, không phải package tùy chọn theo ADR 0027. Nhãn bước (Thêm/Sửa chữ/Xóa/Chuyển…) suy từ diff hai snapshot liên tiếp lúc hiển thị, không gắn metadata tại điểm sửa.

## Consequences
Reload vẫn xem/khôi phục được; file xuất không phình, không nhiễm khi import; tốn quota localStorage có trần.
