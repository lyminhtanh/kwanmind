# Hiển thị nhãn chữ trên desktop rộng và đưa lệnh canvas cơ bản ra bề mặt chính

Status: accepted (PO decision; implemented in `feat/desktop-labels`). Nguồn: kiểm tra UX desktop lần đầu trên `origin/main@618b334`, chốt PO trong `result.txt` (bảng quyết định Lỗi 1-2). Bổ sung ADR 0044/0048/0055, không supersede.

## Context

- Header icon-only (nhãn chữ chỉ qua hover/tooltip) + Trình bày chôn trong ⋯ → "Làm với Bản đồ này", Zoom giấu sau ⋯ của dock, Bố cục chôn sâu nhất trong ⋯ → Hiển thị ›. Người mới dùng chuột không tự khám phá được lệnh chính; phải biết Ctrl+K hoặc `?`.

## Decision

| # | Quyết định | Chốt |
|---|---|---|
| 1 | Ngưỡng nhãn chữ cạnh icon (header) | **Amend PO (lần hạ ngưỡng có điều kiện): từ 900px hiện nhãn nhóm chính** (Cloud/đồng bộ, Khóa, Tập trung; Trình bày vốn là nút chữ). **Nhóm phụ** (Trợ lý/rail, Hướng dẫn) **theo container query trên chính header `.km-top`: hiện khi header ≥1100px**, icon-only + tooltip dưới ngưỡng đó; nếu container query gây reflow nhảy chữ khi kéo cửa sổ thì fallback giữ breakpoint 1100px chỉ cho nhóm phụ. **<900px: icon-only + tooltip** cho mọi nhãn header. Chế độ dễ đọc luôn hiện nhãn (giữ ADR 0044/0056). |
| 2 | Nút Trình bày | Nút chữ "Trình bày" trên header, ngay trước nút ⋯ (cụm phải: … Trợ lý · Tập trung · **Trình bày** · ⋯). Bỏ lối vào Trình bày khỏi ⋯ → "Làm với Bản đồ này" ở desktop; ở ≤480px nút header ẩn theo luật header hẹp sẵn có và Trình bày nằm trong ⋯ (đúng một đường vào có nhãn mỗi viewport). Bảng lệnh (Ctrl+K) giữ lệnh `present`. |
| 3 | Zoom +/− | Đưa ra dock chính cạnh Vừa khung/Về gốc, kèm nhãn phần trăm, khi desktop ≥900px. Dưới 900px giữ ⋯ Thu phóng trong dock. `Ctrl+cuộn` là lối tắt phụ, không thay nút bấm. **Amend xác nhận: giữ nguyên mốc 900px** (ranh giới desktop/mobile sẵn có). |
| 4 | Bố cục | Nút chữ "Bố cục" có menu chọn layout trên header, cạnh segment Bản đồ/Dàn ý (desktop ≥900px); bỏ khỏi subpage Hiển thị ở desktop. Dưới 900px giữ segment Bố cục trong Hiển thị (đúng một đường vào có nhãn mỗi viewport). **Amend xác nhận: giữ nguyên mốc 900px.** |

## Rejected

- Hiện nhãn mọi bề rộng / một breakpoint nhãn duy nhất cho mọi nút: bị bác — đây là nguyên nhân điểm lạ ở 1000–1099px; thay bằng nhãn nhóm chính từ 900px + nhóm phụ theo chỗ trống header (container query, fallback 1100px).
- Để Trình bày/Zoom/Bố cục trong ⋯ kèm nhãn header: hai đường vào, vi phạm nguyên tắc một đường vào có nhãn.

## Consequences

- Mỗi lệnh rút khỏi ⋯ còn đúng một đường vào có nhãn; không còn bản sao trong ⋯.
- Header chật hơn ở ≥900px với nhãn nhóm chính (chấp nhận, tên bản đồ co ellipsis). Tiêu chí đảo ngược cũ được kích hoạt một phần: đây là lần hạ ngưỡng đó, có điều kiện theo nhóm lệnh. ADR 0057 không đổi; hint `pointer: fine` không phụ thuộc ngưỡng nhãn.

## Verification

- E2E `desktop-labels.spec.ts`: ở 1280px thấy nút chữ Trình bày/Bố cục và Zoom dock có %; Trình bày không còn trong ⋯; Bố cục không còn trong Hiển thị ở desktop; nhãn nhóm chính hiện ở 900/1000px, nhóm phụ ẩn ở 1000px và hiện ở ≥1100px (container query), Zoom/Bố cục đúng vị trí desktop từ 900px, header không tràn ở 900px.
