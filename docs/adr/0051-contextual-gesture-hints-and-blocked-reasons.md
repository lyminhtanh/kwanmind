# ADR 0051 — Smart hints cho cử chỉ khám phá và lý do tại nút bị chặn

Status: Accepted (PO feedback vòng 5). Extends ADR 0008.

## Context

Người dùng cuối ảo vòng 5 vẫn hụt các cử chỉ ẩn: giữ lâu/chuột phải mở lệnh, chạm hai lần để sửa chữ trên cảm ứng, và tay kéo `⋮⋮` ở Dàn ý. Nút bị mờ khi khóa/lọc không nói lý do ngay tại nút (`disabled` thuần không focus/tooltip được, nút bị lọc bị ẩn hẳn).

## Decision

1. Thêm ba `HintId` (`longpress`, `doubletap`, `grip`) vào cơ chế ADR 0008: tối đa một smart hint tại một thời điểm, tự ẩn sau 6 giây, tối đa 3 lần mỗi trigger, đóng bằng `×` hoặc làm đúng hành động được gợi ý thì tắt vĩnh viễn; lưu `localStorage` (`kwanmind.hints.v1`); mục “Hiện lại gợi ý” trong Trợ giúp xóa cờ. Không hint nào trong Chế độ tập trung.
2. Trigger chính xác:
   - `longpress`: lần đầu một Chủ đề (không phải gốc) được chọn trên Bản đồ (`longpress:{mapId}`), ưu tiên thấp nhất. Học được (`learnHint`) khi menu mở bằng chuột phải, giữ lâu, hoặc Shift+F10/ContextMenu — mở bằng nút `⋯` không tính là đã học.
   - `doubletap`: thiết bị cảm ứng (`pointer: coarse`), lần đầu vào Dàn ý và một hàng đang được chọn, chưa sửa lần nào. Trên desktop giữ nguyên `hintOutline` hiện có (đã có chữ F2), không thêm hint mới. Học được khi vào chế độ sửa thành công.
   - `grip`: lần đầu hover/focus vào tay kéo `⋮⋮` của một hàng. Học được khi kéo-thả thành công lần đầu. Tooltip của tay kéo luôn mang câu “Kéo dấu ⋮⋮ để chuyển thứ tự — kéo nhầm thì Hoàn tác.” / “Drag the ⋮⋮ handle to reorder — undo if it goes wrong.”
   - Thứ tự ưu tiên khi nhiều trigger cùng chờ: giữ thang ADR 0008 hiện tại, chèn ba hint mới vào nhóm thấp nhất theo thứ tự `longpress` → `doubletap` → `grip`.
3. Phản hồi cử chỉ giữ lâu (không chữ): trong lúc giữ (~500ms trước khi menu mở), hàng/node đậm dần bằng vòng `box-shadow` chạy trọn thời gian giữ (`km-lp-pending`), thay cho hint chữ.
4. Nút bị chặn (khóa/lọc): bỏ `disabled`/ẩn-hẳn, chuyển sang hiện mờ với `aria-disabled`, giữ bấm được để đọc lý do. Mỗi nút mang `title`/`aria-label` dạng “`<Tên lệnh>` — <lý do ngắn>; <hành động mở khóa/tắt lọc>” (chuỗi `blockedLockedReason`, `blockedFilteredReason` trong `strings.ts`). Bấm vào nút mờ hiện một dòng chú thích ngắn (`blockedLockedNote` khi khóa; dòng lý do khi lọc). Áp dụng cho menu lệnh của Chủ đề (`NodeActionsMenu`) và các nút hàng Dàn ý (`＋ Con`/`Cùng cấp`/`Thụt`/`Lùi`, tay kéo). Không thêm hint thứ hai cho khóa — dùng đúng hint `lock` đang có.
5. Chuỗi VI/EN mới vào `strings.ts` theo glossary hiện hành.

## Acceptance

Kiểm chứng bằng mắt trên Bản đồ + Dàn ý + Thư viện ở cả chuột lẫn cảm ứng: hint xuất hiện đúng khoảnh khắc, biến mất khi làm đúng, không hiện lại sau khi đóng `×`, và không có nút mờ nào thiếu lý do. Xem `docs/specs/contextual-hints.md`.
