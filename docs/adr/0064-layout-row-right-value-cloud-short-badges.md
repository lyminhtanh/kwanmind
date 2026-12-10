# ADR 0064 — Hàng Bố cục: nhãn trái đậm – giá trị căn phải muted – một ›; mây bẩn/lỗi hiện chữ ngắn ≥900px

Date: 2026-12-10
Status: accepted (PO chốt bảng quyết định feedback lần 15, amend 0061/0062/0048)

## Decision

- Hàng Bố cục trong ⋯: tách thành hai span cùng dòng — nhãn "Bố cục" trái, đậm như các hàng khác; giá trị bố cục hiện tại căn phải, màu muted (`--muted`); một `›` duy nhất (JSX) ở tận mép phải. Tên truy cập đầy đủ vẫn là `"Bố cục: {giá trị}"` qua `aria-label`. Hàng vẫn mở trang Hiển thị. Đây là mẫu hàng điều hướng chuẩn (tên trái – giá trị muted cuối hàng – chevron): người từ app khác quét hàng đọc đúng cột giá trị, giá trị dài không dính vào nhãn.
- Trạng thái mây ở 900–1100px: dot chú ý giữ nguyên, thêm chữ ngắn khi có chú ý — bẩn → "Chưa lưu", lỗi → "Lỗi lưu", cần đăng nhập lại → "Đăng nhập lại" (EN: "Not saved" / "Save failed" / "Sign in again", khoá strings mới `cloudBadgeDirty/Failed/Relogin`, không tái dùng nhãn dài). Chỉ hiện ở ≥900px bề rộng viewport; ở 900–1100px chữ ngắn hiện ngay không cần hover. Sạch/chưa liên kết vẫn icon-only, không chữ; đang lưu giữ dot+icon, không chữ.
- `aria-label`/`title` giữ nguyên văn đầy đủ `cloudStatusLabel` (ADR 0048/0062) — screen reader và tooltip không mất thông tin.

## Trade-offs đã bác bỏ

- Giá trị Bố cục ở dòng phụ dưới tên: tăng chiều cao menu ⋯ (đang cap theo ADR 0060) và dễ tưởng là hai chức năng cạnh hàng "Hiển thị ›".
- Chữ mây đầy đủ mọi trạng thái mọi bề rộng (ADR 0048 gốc): tràn header ở 900px. Chỉ phóng to dot: vẫn không nói được bẩn hay lỗi.

## Relations

- Amend ADR 0062 mục Cloud/lock signals và định nghĩa hàng Bố cục; mây nay = icon + dot + (chữ ngắn có điều kiện khi dirty/failed/relogin ở ≥900px). Lock giữ theo ADR 0061.
- Amend ADR 0048: chữ trạng thái mây mọi bề rộng → chữ ngắn có điều kiện theo trạng thái; phần còn lại của 0048 giữ nguyên.
- Giữ nguyên một `›` JSX theo amendment ADR 0061 cho hàng Bố cục (trước đây một span liền `"Bố cục: {giá trị} ›"`).

## Verification

E2E 900/1000px: hàng Bố cục hiện nhãn trái đậm, giá trị căn phải muted, đúng một `›`, vẫn mở trang Hiển thị; mây bẩn hiện dot + "Chưa lưu" không cần hover và header không tràn; mây sạch/chưa liên kết không hiện chữ.

## Amendment (ADR 0067, 2026-12-10)

Cloud part superseded: the functional word "Mây"/"Cloud" now shows beside the icon at <=1100px (clean included) and the button always opens the panel instead of saving directly when dirty. Short status badges stay at 900-1100px only; <=899px dot only. Layout-row part unchanged. See 0067-cloud-header-button-always-opens-panel-visible-word.md.
