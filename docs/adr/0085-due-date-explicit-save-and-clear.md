# ADR 0085 — Hạn: Lưu rõ ràng, Xoá hạn áp dụng ngay (amend ADR 0045)

## Quyết định
Ô lịch ngày khác trong Ngăn chi tiết giữ một bản nháp chưa lưu. Khi bản nháp khác hạn đã lưu:
hiện nút "Lưu hạn" (dueSave); Enter trong ô lịch cũng lưu. Blur vẫn lưu như trước để không vỡ
thói quen cũ. Xoá nội dung ô lịch chỉ huỷ bản nháp hiển thị — hạn cũ giữ nguyên, có thông báo
khi ngày không hợp lệ.

Nút "Xoá hạn" áp dụng ngay: đặt `due = null` qua `onDueChange(null)` tại chỗ (kể cả khi chỉ có
bản nháp chưa lưu), không chờ blur, không cần lưu trước. Xoá không đổi dữ liệu hạn hiện có ngoài
hành động xoá tường minh này.

## Hệ quả
Người dùng không còn tưởng đã xoá hạn trong khi hạn cũ âm thầm còn nguyên, và không phải rời
ô lịch mới biết ngày đã được lưu.
