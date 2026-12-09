# Sao chép & Dán Chủ đề (branch clipboard) — ADR 0052

Spec cho tính năng Sao chép/Dán Chủ đề (PO vòng 6, ưu tiên 2). Quyết định đầy đủ nằm ở `docs/adr/0052-topic-copy-paste-clipboard.md`; file này là bản tóm lược làm việc.

## Hành vi chốt

| # | Điểm | Chốt |
|---|---|---|
| 1 | Copy | Cả Nhánh (Chủ đề + con cháu) |
| 2 | Trường đi kèm | Toàn bộ trừ `id`/`parent`/`x`/`y`; gồm `done` (kể cả null), `collapsed` |
| 3 | Cross-link | Nội bộ Nhánh: remap id mới. Ra ngoài: bỏ |
| 4 | Ảnh/đính kèm | Giữ ref+hash (ADR 0038), cấp id đính kèm mới; khác máy mất blob → không lỗi, hiện thông báo |
| 5 | Copy gốc | = copy các con của gốc; dán từng con thành con của đích |
| 6 | Chọn nhiều | Chỉ gốc của rừng đã chọn, giữ thứ tự |
| 7 | Dán | Menu node → con của node bấm, hoặc cùng cấp (con của cha, chèn ngay sau node bấm; ẩn với gốc); menu vùng trống/phím → con của Chủ đề đang chọn (gốc nếu không, nhãn "vào gốc"); free-mode neo điểm bấm |
| 8 | Sau dán | Chọn gốc vừa dán, không sửa chữ; dán lặp được |
| 9 | `level` | Tính lại theo cha mới, trần 3 |
| 10 | Phím | Ctrl/⌘+C copy, Ctrl/⌘+V dán cùng cấp, Ctrl/⌘+Shift+V dán làm con (ở gốc hai phím trùng kết quả: vào gốc), chỉ khi không đang gõ chữ; không có Ctrl+X ở v1 |
| 11 | Clipboard | System clipboard JSON thuần đóng dấu `kwanmind` + bộ nhớ trong tab; mục Dán hiện khi (bộ nhớ tab ∪ clipboard hệ thống hợp lệ, dò lúc mở menu/focus; quyền chối ⇒ chỉ bộ nhớ tab, không lỗi) |
| 12 | Payload | `{app:"kwanmind",kind:"topic-branch",v:1,topics,links}` — TopicInput + done/collapsed/src, sanitize như import |
| 13 | Hoàn tác | Một lần dán = một bước `commitMap` |
| 14 | Locked/trình bày/sửa chữ | Ẩn hẳn Dán; Copy luôn được |

## Menu
- Node menu: thêm "Sao chép Chủ đề" (luôn), "Dán Chủ đề (làm con của Chủ đề này)" và (trừ gốc) "Dán Chủ đề (cùng cấp với Chủ đề này)" khi clipboard hợp lệ, không khóa.
- Menu vùng trống: tối đa 3 mục — Thêm Chủ đề con · Dán Chủ đề · Vừa khung.

## Kiểm thử
Unit `src/lib/topic-clipboard.test.mjs`; bốn cổng: lint, typecheck, test:unit, e2e.
