# Spec — Gợi ý tại chỗ cho cử chỉ & trạng thái ẩn (ADR 0053)

Nguồn: PO vòng 5 (`result.txt` của phiên PO), ADR 0008, ADR 0049, ADR 0048.

## Smart hints mới (một tại một thời điểm, 6 giây, tối đa 3 lần, `localStorage kwanmind.hints.v1`)

| HintId | Trigger | Học được khi | Chữ VI / EN |
|---|---|---|---|
| `longpress` | Chủ đề ≠ gốc được chọn lần đầu trên Bản đồ, chưa từng mở menu bằng cử chỉ | Mở menu bằng chuột phải / giữ lâu / Shift+F10 (`⋯` không tính) | “Giữ lâu vào Chủ đề để mở thêm lệnh — chuột phải cũng được.” / “Long-press a topic for more actions — right-click works too.” |
| `doubletap` | Cảm ứng (`pointer: coarse`), vào Dàn ý lần đầu với một hàng được chọn, chưa sửa lần nào | Vào chế độ sửa thành công | “Chạm hai lần vào hàng để sửa chữ — chạm một lần chỉ chọn hàng.” / “Double-tap a row to edit its text — single tap only selects.” |
| `grip` | Hover/focus tay kéo `⋮⋮` lần đầu | Kéo-thả Dàn ý thành công lần đầu | “Kéo dấu ⋮⋮ để chuyển thứ tự — kéo nhầm thì Hoàn tác.” / “Drag the ⋮⋮ handle to reorder — undo if it goes wrong.” |

- Ưu tiên thấp nhất, sau thang ADR 0008 hiện có; thứ tự nội bộ `longpress` → `doubletap` → `grip`.
- Desktop ở Dàn ý giữ `hintOutline` cũ; cảm ứng thay bằng `doubletap`.
- Không hint trong Chế độ tập trung. Trợ giúp vẫn chứa bảng phím tắt/cử chỉ đầy đủ; “Hiện lại gợi ý” xóa cờ cả ba hint mới.

## Giữ lâu — phản hồi thị giác

Trong lúc giữ, node hiện vòng đậm dần (`km-lp-pending`, 500ms) rồi menu mở. Không chữ.

## Nút bị chặn — lý do tại nút

- Khóa: item menu lệnh thay đổi (`NodeActionsMenu`) và nút hàng Dàn ý (`＋ Con`, `＋ Cùng cấp`, `Thụt`, `Lùi`, tay kéo) hiện mờ, `aria-disabled`, `title`/`aria-label` = `blockedLockedReason` (“<lệnh> — đang khóa, mở khóa để dùng”). Bấm vào nút mờ hiện dòng `blockedLockedNote` cuối menu/hàng.
- Lọc: nút `＋ Con`/`Thụt`/`Lùi` không ẩn hẳn mà hiện mờ với `blockedFilteredReason` (“<lệnh> — tắt lọc để thêm/thụt Chủ đề”). Dòng `outlineFilteredHint` hiện có giữ nguyên.
- Mẫu chung: “<Tên lệnh> — <lý do ngắn>; <hành động mở khóa/tắt lọc>”. Không dùng màu/xám-only để truyền trạng thái.

## Nghiệm thu

Mắt trên Bản đồ + Dàn ý + Thư viện, chuột và cảm ứng: hint đúng khoảnh khắc, tắt khi làm đúng, `×` tắt vĩnh viễn, không nút mờ nào thiếu lý do. E2E: `e2e/contextual-hints.spec.ts`.
