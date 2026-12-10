# ADR 0062 — Top bar gọn: Bố cục/Focus/Rail vào ⋯, trạng thái mây bằng icon+dot (Lock giữ theo ADR 0061)

Date: 2026-12-10
Status: accepted (PO chốt bảng giữ/bỏ/gom desktop+mobile)

## Decision

Desktop header còn: `[≡ + tên Bản đồ]` `[Map|Outline]` `[Cloud]` `[Lock]` `[Assistant]` `[Trình bày]` `[⋯]`. Sprout brand bỏ khỏi header (còn ở welcome/empty state). Nút Bố cục rời header vào ⋯ nhóm Xem màn hình → hàng "Bố cục: {hiện tại} ›" mở trang Hiển thị; nút Focus và Rail cũng vào ⋯ nhóm Xem màn hình (Rail có `aria-pressed`, Focus kèm phụ chú `focusTip`). Assistant và Trình bày giữ trên header desktop.

Lock: theo ADR 0061 mới hơn (đã merge vào main khi PR này rebase) — nút Top Bar là nguồn điều khiển duy nhất, nhãn luôn là hành động kế tiếp, icon lock/unlock thể hiện trạng thái ở mọi bề rộng; không có hàng Lock trong ⋯; chip màn hẹp giữ chỉ-đọc như main. Điểm này thay chốt cũ trong PO gốc của ticket này (Khóa vào ⋯ + chip bấm mở khóa) vì ADR 0061 đã chốt ngược lại sau đó.

Mobile ≤480 giữ ADR 0058 (≡+nhãn, Map|Outline, ⋯+nhãn, FAB Trợ lý, cloud trong ⋯), cộng thêm: bỏ icon Rail trần trên header (vào ⋯), chip khóa/mây-dot mở mọi bề rộng.

## Cloud/lock signals (amend ADR 0048)

- Mây: bỏ nhãn chữ dài ở mọi bề rộng. Tín hiệu thay thế trên chính nút Cloud: (1) chấm chú ý khi bẩn/lỗi/đang lưu/cần đăng nhập lại — hiện ở mọi bề rộng; (2) icon phân biệt "đã lưu sạch" (dấu kiểm) vs "chưa liên kết" (mây rỗng) — lặng nhưng không lẫn; (3) `aria-label`/`title` giữ nguyên văn đầy đủ `cloudStatusLabel`. Trade-off: người mới không đọc được "Chưa lưu" ở 900px mà không hover — chấp nhận dot+tooltip, không chấp nhận mất tín hiệu bẩn.
- Khóa: giữ nút Top Bar theo ADR 0061 (nguồn duy nhất, `aria-pressed`, nhãn hành động kế tiếp Mở khóa/Khóa sửa, icon phân biệt trạng thái) — trạng thái khóa nhìn thấy được ở mọi bề rộng qua chính nút này.

## ADR relations

- Amend 0048: chữ trạng thái mây mọi bề rộng → dot/icon-state (mây). Phần khóa của 0048 giữ qua ADR 0061.
- Supersede một phần 0056 #4: Bố cục vào ⋯ ở desktop; #2 (Trình bày nút chữ ≥900) giữ nguyên. Rủi ro khám phá Bố cục được PO chấp nhận vì Bố cục là cài đặt một lần, khác Trình bày theo phiên. Đảo ngược rẻ nhất nếu cần: giữ nút chữ Bố cục ≥1100.
- Giữ nguyên: 0056 #1 ngưỡng nhãn mềm ≥1100/EasyRead, 0007 một hàng không wrap, 0025 mở khóa một bấm, 0058 mobile, 0055 cấu trúc ⋯ 3 nhóm (thêm hàng Bố cục/Focus/Rail vào Xem màn hình).

## Verification criteria

Ở 1280/1440/360: header một hàng không tràn; Trình bày và Lock thấy trên header desktop, Bố cục/Focus/Rail tìm thấy trong ⋯ bằng chuột; dot mây khi bẩn luôn nhìn thấy không cần hover; mobile không còn Rail trần.

## Amendment (ADR 0067, 2026-12-10)

"Cloud = icon + dot" amended: the cloud button shows the word "Mây"/"Cloud" at <=1100px (visible even at <=480px) and always opens the Cloud panel — pressing it never saves directly (dirty) nor jumps to the Drive card (relogin); saving is only the labelled button inside the panel. See 0067.
