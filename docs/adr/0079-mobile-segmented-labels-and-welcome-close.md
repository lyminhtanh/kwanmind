# Mobile header: segmented Map/Outline luôn hiện chữ; nút đóng welcome là nút vuông ở góc thẻ (amends ADR về header hẹp/welcome)

## Context
PO review trên ảnh mobile 390px: segmented Map/Outline ở header chỉ còn pill đen trống — chữ bị ẩn bởi `@media (max-width:480px){ .km-top .km-seglabel{display:none} }` (`src/app/globals.css:559`), rule này áp cho cả segmented chuyển view lẫn nút theme. Nút đóng (×) của welcome ở mobile thành pill ngang chiếm toàn chiều rộng vì `.km-welcome` mobile dùng `flex-direction:column; align-items:stretch` (`src/app/globals.css:598`) và nút × chưa có class riêng, trong khi nút "Đã hiểu" (`km-welcome-secondary`) lại bị ẩn ở ≤399px — người dùng không phân biệt được đâu là hành động chính, đâu là đóng.

## Decision
1. Segmented Bản đồ/Dàn ý (Map/Outline) luôn hiện chữ ở mọi bề rộng, kể cả 360px và 390px: bỏ rule ẩn `.km-seglabel` ở ≤480px; thay vào đó thu gọn nút (padding/font caption, min-width theo nội dung) và để tên bản đồ co/truncate trước. Nút theme-quick vẫn ẩn ở ≤640px như cũ nên không bị ảnh hưởng. Easy-read mode giữ nguyên ưu tiên chữ to (ADR 0056/0058).
2. Nút × đóng welcome thành nút vuông `var(--control-min)` × `var(--control-min)`, đặt tuyệt đối ở góc trên-phải của thẻ welcome (class `km-welcome-close`), không còn stretch theo cột, không còn là pill ngang hàng nút chính. Vẫn dismiss = `markWelcome("dismissed")`, aria-label giữ nguyên (`t.dismissHint`).

## Consequences
Thuần CSS/JSX class; không đổi strings của segmented (Bản đồ/Dàn ý, Map/Outline giữ nguyên theo GLOSSARY), không đổi hành vi đóng welcome. Header mobile chật hơn về bề ngang cho segmented nên tên bản đồ truncate sớm hơn — đúng thứ tự ưu tiên chữ của control chính.
