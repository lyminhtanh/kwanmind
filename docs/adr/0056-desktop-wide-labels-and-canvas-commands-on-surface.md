# Hiển thị nhãn chữ trên desktop rộng và đưa lệnh canvas cơ bản ra bề mặt chính

Status: accepted (PO decision; implemented in `feat/desktop-labels`). Nguồn: kiểm tra UX desktop lần đầu trên `origin/main@618b334`, chốt PO trong `result.txt` (bảng quyết định Lỗi 1-2). Bổ sung ADR 0044/0048/0055, không supersede.

## Context

- Header icon-only (nhãn chữ chỉ qua hover/tooltip) + Trình bày chôn trong ⋯ → "Làm với Bản đồ này", Zoom giấu sau ⋯ của dock, Bố cục chôn sâu nhất trong ⋯ → Hiển thị ›. Người mới dùng chuột không tự khám phá được lệnh chính; phải biết Ctrl+K hoặc `?`.

## Decision

| # | Quyết định | Chốt |
|---|---|---|
| 1 | Ngưỡng nhãn chữ cạnh icon (header) | **≥1100px: hiện nhãn cạnh icon** cho nút quan trọng. **900–1099px và <900px: icon-only + tooltip**; mọi affordance quan trọng phải còn đường vào bằng chữ ở nơi khác (nút chữ Trình bày/Bố cục, dock có nhãn, menu ⋯). Chế độ dễ đọc luôn hiện nhãn (giữ ADR 0044 cho nhóm đó). |
| 2 | Nút Trình bày | Nút chữ "Trình bày" trên header, ngay trước nút ⋯ (cụm phải: … Trợ lý · Tập trung · **Trình bày** · ⋯). Bỏ lối vào Trình bày khỏi ⋯ → "Làm với Bản đồ này" ở desktop; ở ≤480px nút header ẩn theo luật header hẹp sẵn có và Trình bày nằm trong ⋯ (đúng một đường vào có nhãn mỗi viewport). Bảng lệnh (Ctrl+K) giữ lệnh `present`. |
| 3 | Zoom +/− | Đưa ra dock chính cạnh Vừa khung/Về gốc, kèm nhãn phần trăm, khi desktop ≥900px. Dưới 900px giữ ⋯ Thu phóng trong dock. `Ctrl+cuộn` là lối tắt phụ, không thay nút bấm. |
| 4 | Bố cục | Nút chữ "Bố cục" có menu chọn layout trên header, cạnh segment Bản đồ/Dàn ý (desktop ≥900px); bỏ khỏi subpage Hiển thị ở desktop. Dưới 900px giữ segment Bố cục trong Hiển thị (đúng một đường vào có nhãn mỗi viewport). |

## Rejected

- Hiện nhãn mọi bề rộng: header tràn tên bản đồ/segment ở 900–1099px và hẹp hơn.
- Để Trình bày/Zoom/Bố cục trong ⋯ kèm nhãn header: hai đường vào, vi phạm nguyên tắc một đường vào có nhãn.

## Consequences

- Mỗi lệnh rút khỏi ⋯ còn đúng một đường vào có nhãn; không còn bản sao trong ⋯.
- Header chật hơn ở ≥1100px (chấp nhận). Tiêu chí đảo ngược: nếu ≥1100px vẫn tràn/reflow header ở 1280/1440, hạ ngưỡng hoặc rút nhãn về nhóm phụ.

## Verification

- E2E `desktop-labels.spec.ts`: ở 1280px thấy nút chữ Trình bày/Bố cục và Zoom dock có %; Trình bày không còn trong ⋯; Bố cục không còn trong Hiển thị ở desktop; nhãn header ẩn ở 1000px, hiện ở 1280px.
