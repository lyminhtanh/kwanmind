# Audit A — Desktop Dàn ý (2026-12-15)

- Nguồn chụp: live https://kwanmind.pages.dev (server bounded cục bộ không khởi động được:
  worktree thiếu `node_modules/.bin/next`). URL live: https://kwanmind.pages.dev
- Spec đối chiếu: `spec-outline-ui.md` (PO-O1…O11), mặc định mở app là Bản đồ.
- Điểm: **6,5/10**

## 1. Mặc định mở = Bản đồ — ĐẠT

![Mặc định mở app là Bản đồ với các nút Map/Outline ở trên cùng](/home/lmt/workplace/kwanmind-audit/docs/audits/outline-compare-2026-12-15/A-desktop/01-default-open-map.png)

- Nguyên tắc: Spec "Mặc định mở app vẫn là Bản đồ" / ưu tiên Bản đồ (GLOSSARY).
- Severity: đạt. Fix: không cần.

## 2. Dàn ý mặc định: Định nghĩa tắt, hàng gọn, phím tắt hiển thị — ĐẠT MỘT PHẦN

![Dàn ý mặc định: thanh tìm kiếm, bộ lọc Việc chưa xong, toggle Định nghĩa tắt, thanh xuất PDF và danh sách hàng thụt cấp](/home/lmt/workplace/kwanmind-audit/docs/audits/outline-compare-2026-12-15/A-desktop/02-outline-default.png)

- Nguyên tắc vi phạm: **Định danh thụt cấp bằng màu/chiều sâu không đủ** — cấp chỉ đọc được
  qua thụt lề; cây mẫu còn lặp mỗi Chủ đề hai lần (EN + VI cạnh nhau) nên thụt lề bị nhiễu.
- Severity: trung bình. Fix: hiện số cấp thị giác nhỏ (1.2.1) cạnh hàng thay vì chỉ thụt lề.

## 3. Bật "Hiện Định nghĩa trong Dàn ý" — ĐẠT HÀNH VI, TRẠNG THÁI TOGGLE KHÓ ĐỌC

![Dàn ý khi bật Định nghĩa: dòng Định nghĩa rút gọn hiện dưới Chủ đề gốc và Nhánh cấp 1](/home/lmt/workplace/kwanmind-audit/docs/audits/outline-compare-2026-12-15/A-desktop/03-outline-definitions-on.png)

- Nguyên tắc vi phạm: **Trạng thái điều khiển không nhìn thấy được** — nút toggle
  "Show definitions in Outline" trông y hệt khi tắt/bật; người dùng không biết đang bật.
  Ngoài ra Định nghĩa chỉ thấy ở 3 hàng có Định nghĩa, hàng lá không có dữ liệu mẫu để kiểm chứng.
- Severity: trung bình. Fix: nút toggle hiện trạng thái On/Off bằng chữ + màu nền rõ như nút Outline đang chọn.

## 4. Ô sửa tại chỗ — KHÔNG THẤY Ô NHẬP, CHỈ THẤY HÀNG ĐƯỢC CHỌN

![Hàng được chọn trong Dàn ý với nút Edit topic, Go to Map, Add child topic; không thấy ô nhập đang sửa](/home/lmt/workplace/kwanmind-audit/docs/audits/outline-compare-2026-12-15/A-desktop/04-outline-editing-cell.png)

- Nguyên tắc vi phạm: **Phản hồi chỉnh sửa tại chỗ (PO-O11)** — double-click/F2 theo hint
  nhưng ảnh chụp không phân biệt được trạng thái đang sửa với đã chọn; hint chữ ở dưới
  ("double-click or F2 to edit") mâu thuẫn dòng hint trên ("Enter/F2: edit").
- Severity: cao. Fix: ô đang sửa hiện đường viền + con trỏ + nền khác hàng đã chọn;
  thống nhất một hint duy nhất cho Enter/F2.

## 5. Thanh xuất PDF từ Dàn ý — ĐẠT, NHƯNG NHỎ VÀ NẰM TRỘN TRONG LỌC

![Thanh xuất PDF của Dàn ý: checkbox Include definitions, Include colour labels và nút Export outline PDF](/home/lmt/workplace/kwanmind-audit/docs/audits/outline-compare-2026-12-15/A-desktop/05-pdf-export-bar.png)

- Nguyên tắc vi phạm: **CTA chính bị chìm (PO-O10)** — checkbox ~14px (<48px theo spec
  "Mọi nút chạm ≥48px"), nút Export là pill xám giống hệt các nút lọc, không tách nhóm.
- Severity: trung bình. Fix: đưa Export outline PDF thành nút chính có màu nhấn,
  checkbox kèm Nhãn màu cao ≥48px.

## 6. Sau Enter tách dòng + cuộn xuống dưới Dàn ý — THẤY RÕ PHÍA SOUTHMORE, VĂN BẢN TRÙNG

![Cuối Dàn ý: hàng bị chồng chữ (Chợ Bến Thành... đè lên dòng dưới) và mỗi Chủ đề lặp hai lần EN/VI](/home/lmt/workplace/kwanmind-audit/docs/audits/outline-compare-2026-12-15/A-desktop/06-outline-after-enter-split.png)

- Nguyên tắc vi phạm: **Chồng lấp nội dung khi cuộn/sửa** — hàng "Chợ Bến Thành và Nhà thờ Đức Bà"
  bị chữ đè lên hàng trên; thụt cấp sâu tới 4 mức khiến tên EN+VI tràn và chạm nhau.
  Đây là khuyết tật hiển thị, không chỉ là dữ liệu mẫu.
- Severity: cao. Fix: hàng Dàn ý giữ chiều cao tối thiểu theo số dòng, cắt tên phụ
  (VI) thay vì để tràn chồng khi tên dài.

## 7. Thu gọn Nhánh trong Dàn ý — NÚT TO, CHIẾM NGANG, ĐÈ ĐƯỜNG THỤT CẤP

![Bánh dưới: nút Collapse dạng pill to ở đầu mỗi Nhánh, che đường kẻ thụt cấp và làm hàng lệch cột](/home/lmt/workplace/kwanmind-audit/docs/audits/outline-compare-2026-12-15/A-desktop/07-outline-after-collapse.png)

- Nguyên tắc vi phạm: **Nút thu/mở tại chỗ (PO-O5)** — nút "Collapse" hình viên thuốc
  ~110px ở mọi Nhánh làm cột thụt cấp vỡ hàng, che đường dẫn cấp; chỉ hàng gốc mới có
  chữ "has a definition" kèm biểu tượng, các hàng còn lại biểu tượng ▤ nhỏ không chữ.
- Severity: cao. Fix: nút thu/mở nhỏ (48px) đặt ngay trước tên Chủ đề, biểu tượng
  nội dung phụ kèm chữ hoặc tooltip cho mọi hàng, không chỉ hàng gốc.

## Kiểm chứng bổ sung (không chụp riêng)

- PO-O1 nhãn cấp SR: hàng có aria-label nhưng số cấp không hiện thị giác (mục 2).
- PO-O9 đa chọn Shift+↑/↓: hint có trên màn hình; chưa kiểm chứng hàng loạt xoá/chuyển Việc.
- PO-O4 ảnh inline: dữ liệu mẫu không có ảnh nên không kiểm chứng được khung thay thế.
- PO-O6 biểu tượng nội dung phụ: ▤ có trên hầu hết hàng nhưng không có chữ đi kèm
  trừ khi hàng được chọn ở gốc — sai spec "hiện biểu tượng kèm chữ khi chọn" ở mức một phần.

## Chặn 10/10 — chính xác những gì còn thiếu

1. Toggle Định nghĩa phải nhìn thấy trạng thái bật/tắt (mục 3).
2. Ô đang sửa phải phân biệt rõ với hàng đã chọn; một hint Enter/F2 duy nhất (mục 4).
3. Sửa chồng chữ ở hàng tên dài/sâu (mục 6) — khuyết tật hiển thị bắt buộc sửa.
4. Nút thu/mở 48px không phá cột thụt cấp; biểu tượng nội dung phụ có chữ mọi hàng (mục 7).
5. Xuất PDF: CTA chính tách nhóm, mục chạm ≥48px (mục 5).
6. Số cấp thị giác cạnh hàng, giảm nhiễu lặp EN+VI ở dữ liệu mẫu (mục 2).
