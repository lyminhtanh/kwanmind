# Hint chào phải mô tả đúng số lần nhấp của thao tác sửa

Status: accepted (PO decision; implemented in `feat/desktop-labels`). Nguồn: chốt PO Lỗi 1-2 trên `origin/main@618b334`. Bổ sung ADR 0049 (welcome) và ADR 0053 (contextual hints).

## Context

- Hint chào cũ ghi "Bấm vào ô chữ để sửa" trong khi click 1 lần chỉ chọn, phải nhấp đúp mới sửa — tự mâu thuẫn với hành vi thật. Hint cảm ứng (long-press, chạm hai lần) vẫn xuất hiện trên desktop chuột/phím. Hint khi đang sửa ghi "Shift+Tab để tách" dễ học nhầm.

## Decision

| # | Quyết định | Chốt |
|---|---|---|
| 1 | Chữ hint chào | **"Nhấp đúp vào chữ để sửa · Nhấp đúp chỗ trống để thêm ý"** (VI), EN tương ứng "Double-click the text to edit · Double-click empty space to add an idea." |
| 2 | Hint khi đang sửa | Giữ "Esc để xong", bỏ "Shift+Tab để tách Chủ đề" khỏi desktop (EN: "Esc to finish"). |
| 3 | Hint theo con trỏ | Mọi hint cảm ứng (long-press, chạm hai lần) chỉ hiện khi `pointer: coarse`; tắt trên `pointer: fine` (desktop). Hint chỉ mô tả hành vi đã kiểm chứng trên bề mặt đó. |

## Consequences

- Mọi hint mới phải kiểm chứng trên desktop trước khi ship; hint cảm ứng không rò sang `pointer:fine`.

## Verification

- E2E: welcome chứa "Nhấp đúp vào chữ để sửa"; chuỗi cũ "Bấm vào ô chữ để sửa" vắng mặt ở cả hai ngôn ngữ (strings VI/EN cùng đổi).
