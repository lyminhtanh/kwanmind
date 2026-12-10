# Menu ⋯ chia 3 nhóm + Hiển thị là trang con trong cùng popover, Esc/scrim lùi một bước

Status: accepted (PO decision; implemented in `feat/more-menu-groups`). Nguồn: feedback người dùng cuối ảo lần 14, mục 5 (chốt PO trong `result.txt` vòng 14 trên `origin/main@3cd911d`). Không supersede ADR nào; bổ sung glossary. **Amended by ADR 0060** (§4/Rationale đảo quyết định 3 toggle, thêm §11–12 tương đương): toggle chuyển sang Ngăn chi tiết “Học và tập trung”, bỏ hàng Trợ lý trùng trong ⋯.

## Context

- Menu ⋯ (`Xem thêm`) trước đây là một cột phẳng không tiêu đề nhóm, lệnh Xuất PNG/Xuất PDF nằm ngay trên cùng — người chỉ muốn xem sợ bấm nhầm.
- “Hiển thị” mở từ trong ⋯ nhưng đóng ⋯ hẳn (`setDisplayOpen(true); setMoreOpen(false)`) — cảm giác “mở trong mở”, mất vị trí. Esc khi Hiển thị mở đóng thẳng về canvas, không trả focus.
- Nhãn thật của nút ⋯ là `moreActions: "Xem thêm"`; ADR này **giữ nguyên** nhãn đó. Đổi tên thành “Thao tác khác” là quyết định riêng, không gộp ở đây.

## Decision — bảng chốt PO

| # | Quyết định | Chốt |
|---|---|---|
| 1 | Số nhóm trong ⋯ | **3 nhóm có tiêu đề nhỏ**, thứ tự trên xuống: `Xem màn hình` → `Làm với Bản đồ này` → `Lưu và xuất file` |
| 2 | Tên nhóm | Dùng đúng nguyên văn: `Xem màn hình` / `Làm với Bản đồ này` / `Lưu và xuất file` (khóa `moreGroupView`/`moreGroupMap`/`moreGroupFile` trong `strings.ts`, VI+EN). EN: `View screen` / `This map` / `Save and export file`. |
| 3 | Nội dung `Xem màn hình` | Hiển thị › (đầu nhóm) · Tìm lệnh (⌘K) · Thư viện (chỉ `narrow480`) · Chế độ tập trung (chỉ `narrow480`) |
| 4 | Nội dung `Làm với Bản đồ này` | Mở rộng tất cả · Thu gọn tất cả · Trình bày · Khóa sửa/Mở khóa · bật/tắt Hẹn giờ tập trung, Giọng đọc Chủ đề, Nhắc hạn Việc · Trợ giúp · Trợ lý vẽ bản đồ (cuối nhóm) |
| 5 | Nội dung `Lưu và xuất file` (cuối menu, cách nhóm trên bằng đường kẻ) | Xuất PNG · Xuất PDF · File bản đồ · Lưu lên mây (chỉ `narrow480`). Không thêm bước hỏi lại — tách nhóm là chốt chính. |
| 6 | Mô hình điều hướng Hiển thị | **Một popover duy nhất, hai trang** (`morePage: "more" \| "display" \| null` thay cặp state loại trừ `moreOpen`/`displayOpen`): nút ⋯ giữ `aria-expanded=true` ở cả hai trang; hàng “Hiển thị” có dấu `›`, `aria-haspopup="menu"`. |
| 7 | Nút quay lại | Đầu trang Hiển thị: nút `← Quay lại — Xem thêm` (khóa sẵn `backBtn`) cao ≥48px (`--control-min`). Chỉ hiện khi vào từ ⋯ (hiện là đường duy nhất). |
| 8 | Esc + scrim | Esc ở trang Hiển thị → quay lại trang ⋯, focus về hàng “Hiển thị”. Esc ở trang ⋯ → đóng, focus về nút ⋯ (giữ hành vi cũ). Bấm scrim: cùng nghĩa “lùi một bước”. |
| 9 | Keyboard/focus | Mở ⋯ focus vào hàng Hiển thị (phần tử đầu); vào Hiển thị focus vào nút Quay lại; trang Hiển thị là `role="dialog"` + `aria-label="Hiển thị"`. |
| 10 | Thứ tự trong nhóm | Giữ thứ tự tương đối hiện tại trong code; lệnh chỉ-hiện-ở-màn-hẹp giữ điều kiện `narrow480`. Ticket chỉ phân nhóm, không đổi lệnh. |

## Rationale

- Tách nhóm file xuống cuối + đường kẻ + tiêu đề riêng chặn đúng lo ngại “sợ bấm nhầm Xuất PDF khi chỉ muốn xem” mà không thêm bước hỏi lại gây phiền (xuất file không phá dữ liệu).
- Một popover hai trang sửa đúng gốc “mở trong mở”: popover không biến mất khi vào Hiển thị nữa nên không còn cảm giác lạc; Esc/scrim “lùi một bước” nhất quán, không mất vị trí.
- Ba toggle tính năng thuộc `Làm với Bản đồ này` vì là cài đặt trong app, không phải xuất dữ liệu ra ngoài.

## Rejected

- 2 nhóm như feedback đề xuất: nhóm file cần riêng để tách lệnh xuất khỏi lệnh xem/tác động.
- Thêm hộp hỏi lại trước khi xuất: xuất không phá dữ liệu; phiền thêm không chặn được nhầm lẫn chính.
- Đổi tên nút ⋯ thành “Thao tác khác” trong ticket này: quyết định riêng (`strings.ts:27` hiện là “Xem thêm”).

## Consequences cho dev (đã làm khi code)

- `mindmap-studio.tsx`: state `morePage` thay `moreOpen`/`displayOpen`; nhánh Esc; focus (`displayRowRef`/`backBtnRef`); nhóm lại menu ⋯ theo bảng trên; nút Quay lại đầu trang Hiển thị.
- `strings.ts`: thêm `moreGroupView`/`moreGroupMap`/`moreGroupFile` VI+EN.
- `GLOSSARY.md`: thêm “Trang con trong ⋯” và cụm 3 tên nhóm.
- `globals.css`: `.km-moregroup`, `.km-backbtn` (≥48px qua `--control-min`) — không hardcode màu/giá trị thị giác ngoài token.
- E2E `mindmap.spec.ts`: kiểm 3 tiêu đề nhóm + thứ tự (Xuất PDF sau đường kẻ ở cuối), nút Quay lại, Esc lùi một bước + focus, scrim lùi một bước, nút ⋯ giữ `aria-expanded` khi ở trang Hiển thị.
