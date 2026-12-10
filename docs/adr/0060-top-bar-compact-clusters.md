# ADR 0060 — Top bar gọn còn 6 cụm: Bố cục/Focus/Rail/Lock vào ⋯, trạng thái mây bằng icon+dot, chip khóa hiện mọi bề rộng

Date: 2026-12-10
Status: accepted (PO chốt bảng giữ/bỏ/gom desktop+mobile)

## Decision

Desktop header còn 6 cụm: `[≡ + tên Bản đồ]` `[Map|Outline]` `[Cloud]` `[Assistant]` `[Trình bày]` `[⋯]` (+ chip khóa khi đang khóa). Sprout brand bỏ khỏi header ( còn ở welcome/empty state). Nút Bố cục rời header vào ⋯ nhóm Xem màn hình → hàng "Bố cục: {hiện tại} ›" mở trang Hiển thị; nút Focus và Rail cũng vào ⋯ nhóm Xem màn hình (Rail có `aria-pressed`, Focus kèm phụ chú `focusTip`). Assistant và Trình bày giữ trên header desktop.

Mobile ≤480 giữ ADR 0058 (≡+nhãn, Map|Outline, ⋯+nhãn, FAB Trợ lý, cloud trong ⋯), cộng thêm: bỏ icon Rail trần trên header (vào ⋯), chip khóa/mây-dot mở mọi bề rộng.

## Cloud/lock signals (amend ADR 0048)

- Mây: bỏ nhãn chữ dài ở mọi bề rộng. Tín hiệu thay thế trên chính nút Cloud: (1) chấm chú ý khi bẩn/lỗi/đang lưu/cần đăng nhập lại — hiện ở mọi bề rộng; (2) icon phân biệt "đã lưu sạch" (dấu kiểm) vs "chưa liên kết" (mây rỗng) — lặng nhưng không lẫn; (3) `aria-label`/`title` giữ nguyên văn đầy đủ `cloudStatusLabel`. Trade-off: người mới không đọc được "Chưa lưu" ở 900px mà không hover — chấp nhận dot+tooltip, không chấp nhận mất tín hiệu bẩn.
- Khóa: nút khóa thường trực bỏ; khi đang khóa chip "Đang khóa" (icon+chữ) hiện trên header mọi bề rộng và là nút bấm mở khóa một thao tác (ADR 0025 giữ). Không khóa thì lặng — khóa qua ⋯ nhóm Làm với Bản đồ này.

## ADR relations

- Amend 0048: chữ trạng thái mọi bề rộng → dot/icon-state (mây) + chip chữ chỉ khi khóa.
- Supersede một phần 0056 #4: Bố cục vào ⋯ ở desktop; #2 (Trình bày nút chữ ≥900) giữ nguyên. Rủi ro khám phá Bố cục được PO chấp nhận vì Bố cục là cài đặt một lần, khác Trình bày theo phiên. Đảo ngược rẻ nhất nếu cần: giữ nút chữ Bố cục ≥1100.
- Giữ nguyên: 0056 #1 ngưỡng nhãn mềm ≥1100/EasyRead, 0007 một hàng không wrap, 0025 mở khóa một bấm, 0058 mobile, 0055 cấu trúc ⋯ 3 nhóm (thêm hàng Bố cục/Focus/Rail vào Xem màn hình).

## Verification criteria

Ở 1280/1440/360: header một hàng không tràn; Trình bày thấy trên header desktop, Bố cục/Focus/Rail tìm thấy trong ⋯ bằng chuột; dot mây khi bẩn và chip "Đang khóa" luôn nhìn thấy không cần hover; mobile không còn Rail trần.
