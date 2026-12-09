# 0034 — Hình dạng Chủ đề trong File bản đồ

- Trạng thái: Accepted (PO-SH1..12)

Hình dạng là nội dung File bản đồ (trường tuỳ chọn thuần `s` trên mỗi Chủ đề,
cùng mẫu `i` ở ADR 0010 và `u` ở ADR 0032), không phải trạng thái trình duyệt:
PNG/PDF phải vẽ giống màn hình và file rời máy vẫn giữ hình.

V1 đúng 3 hình, cùng khung chữ nhật, chỉ khác bán kính: `rounded` (mặc định,
token `--radius-node`), `rect` (0), `pill` (`min(w,h)/2`, padding ngang tăng
thêm phần inset). Loại tròn/elip, diamond, lục giác, bát giác, cloud, line,
embedded: bóp diện tích chữ, tràn/truncate vô nghĩa, ngoài bằng chứng nhu cầu
(MindNode research 5.3, hạng 3/6). Hình từng Chủ đề (kể cả Chủ đề gốc, Mầm giữ
nguyên), không theo Mức/Bản đồ, không áp hàng loạt ở v1. Vắng `s` = `rounded`,
không migration.

Import: giá trị lạ/không phải chuỗi → bỏ, Chủ đề về mặc định, báo trong phản
hồi import (`skippedShapes`), không thay bằng hình khác, không hỏng Bản đồ.

OPML không mang hình (nêu trong chuỗi mất mát `opmlLossy` VI/EN, ADR 0029);
Dàn ý không vẽ hình. PNG/PDF/canvas dùng chung hàm thuần
`topicShapeRadius`/`topicShapeInset` trong `src/lib/mindmap.ts` + parity test.
Hình chỉ đổi bán kính, không đổi màu token nào (giữ audit tương phản ADR 0016).
Đổi/xoá hình qua đường commit hiện có: một thao tác = một bước Hoàn tác.
