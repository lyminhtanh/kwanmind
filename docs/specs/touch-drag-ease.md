# Giảm khó kéo thả cảm ứng (ADR 0056)

| Chốt PO | Hành vi | Nghiệm thu |
|---|---|---|
| 1 ↑/↓ thay kéo | Hàng đã chọn hiện `↑ Lên`/`↓ Xuống` ≥48px; bấm đổi 1 bậc cùng cấp, báo vị trí mới | Đổi thứ tự không cần kéo |
| 2 Phân biệt pan/kéo node | Chạm nền trống → pan; chạm thân ô → kéo node; ô kéo nổi, ô đích có viền | Hai hành vi không chồng |
| 3 Hoàn tác sau kéo | Thanh Hoàn tác nổi ~8s sau kéo thả/nút; 1 chạm về nguyên trạng | Kéo nhầm → Hoàn tác → khôi phục |
| 4 Vùng bắt ≥48px | Tay cầm ⋮⋮ và nút hàng ≥48×48px | Tay run vẫn bấm trúng |
| 5 Nhãn chữ kèm icon | Nút ghi ↑ Lên / ↓ Xuống, không chỉ icon | Nhận diện ngay với người mới |

Kéo ⋮⋮ giữ làm lối tắt phụ. Ngoài phạm vi: chữ trong ô đông nhánh, icon ⋯ nhỏ.
