# Thay kéo-thả Dàn ý bằng nút Lên/Xuống; phân biệt pan/kéo node; Hoàn tác nổi sau khi kéo

Status: accepted (PO chốt phiên 15; implemented in `fix/touch-drag-ease`). Không supersede ADR nào.

## Context
Bằng chứng PO lớn tuổi: kéo ⋮⋮ trong Dàn ý khó nhất (tay run, nhầm kéo cả màn hình); kéo nhầm gây hoảng, sợ hỏng dữ liệu.

## Decision
1. Nút `↑ Lên` / `↓ Xuống` (chữ kèm mũi tên) trên hàng Dàn ý đã chọn là đường đổi thứ tự chính thức, bên cạnh kéo ⋮⋮ giữ làm lối tắt phụ. Bấm đổi vị trí ngay 1 bậc cùng cấp (`outlineMoveByStep`), hiện thông báo "Đã chuyển tới vị trí {n}".
2. Vùng chạm tối thiểu 48px cho tay cầm ⋮⋮, nút ↑/↓ và mọi nút hàng Dàn ý (`.km-ol-grip`, `.km-ol-btn` ≥48px) — đúng chuẩn dock sẵn có.
3. Pan vs kéo node tách bạch: chạm nền trống = pan (đã có sẵn: pan chỉ khi không chạm `.km-node`); chạm thân ô = kéo node. Khi đang kéo node: ô được kéo nổi (`km-dragging`), ô đích thả hiện đường viền đích rõ (`km-drop-target`).
4. Sau khi thả kéo (Dàn ý hoặc canvas) hay bấm ↑/↓: thanh "Hoàn tác" nổi ngắn hạn (~8 giây), 1 chạm khôi phục vị trí cũ qua undo sẵn có. Không hộp thoại chặn, không hỏi trước.
5. Strings khóa mới VI/EN trong `strings.ts`: `outlineMoveUp/Down`, `outlineMoveUpShort/DownShort`, `outlineMovedTo`, `movedUndo`. `hintGrip` trỏ tới nút ↑/↓ trước, kéo phụ sau.

## Consequences
- Đổi thứ tự Dàn ý hoàn toàn bằng nút bấm được, không cần kéo — nghiệm thu chính.
- Kéo còn lại là phụ; chuẩn 48px áp cho hàng Dàn ý; Hoàn tác nổi là cơ chế sửa lỗi thay xác nhận trước; pan chỉ từ nền trống.
- Ngoài phạm vi: phóng to chữ trong ô khi nhiều nhánh, icon ⋯ nhỏ — đợt chạm/chữ riêng.

## Implementation
- `src/lib/mindmap.ts`: `outlineMoveByStep(state, id, dir)` + test `mindmap.test.mjs`.
- `src/components/studio/OutlineView.tsx`: nút ↑/↓, thông báo vị trí + Hoàn tác nổi sau kéo/nút.
- `src/components/mindmap-studio.tsx`: nối `onMoveStep`/`onUndoMove`, toast Hoàn tác sau kéo canvas, highlight ô kéo/đích.
- Spec: `docs/specs/touch-drag-ease.md`; e2e: `e2e/touch-drag.spec.ts`.
