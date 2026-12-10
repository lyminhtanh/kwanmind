# Chủ đề bị ẩn bởi Chi tiết tối đa: đếm và báo trong Dàn ý/tìm kiếm, nút mở rộng một mức (amends ADR 0048, ADR 0078)

## Context
Chi tiết tối đa (Gọn/Chi tiết/Đầy đủ, ADR 0078) ẩn Chủ đề theo Mức lặng lẽ: trong Dàn ý và khi tìm kiếm, người dùng không biết có Chủ đề bị ẩn hay kết quả khớp bị lọc mất, cũng không có đường tắt tại chỗ để hiện thêm.

## Decision (amends ADR 0048 detail-cap note, ADR 0078 names)
1. Hàm thuần trong `src/lib/mindmap.ts`: `countTopicsHiddenByDetailLevel(state, maxLevel)` đếm Chủ đề có `level > maxLevel` (không phụ thuộc nhánh thu gọn — lý do ẩn là mức, không phải thu gọn); `countHiddenSearchMatches(state, maxLevel, foldedQuery, onlyUnfinished, textOf)` đếm kết quả khớp tìm kiếm bị mức lọc, cùng quy tắc khớp như `searchOutline` (gõ đã fold, chỉ-việc-chưa-xong) và bỏ qua nhánh thu gọn như tìm kiếm.
2. Dòng nhỏ trong Dàn ý hiện khi số đếm > 0 và mức < Đầy đủ: `hiddenByDetail` “{n} Chủ đề đang bị ẩn bởi Chi tiết tối đa — mở rộng để xem” (EN tương ứng); khi đang tìm kiếm dùng `hiddenSearchMatches` “{n} Chủ đề khớp tìm kiếm đang bị ẩn bởi Chi tiết tối đa — mở rộng để xem”, kể cả khi kết quả hiện ra bằng 0.
3. Nút kề dòng (`expandDetailOne`) tăng Chi tiết tối đa đúng một mức qua cùng `trackLevelChange` như dock; không đổi nội dung Bản đồ, không lưu trường mới.
4. Tên UI giữ “Chi tiết tối đa” theo ADR 0078 (không quay lại “Mức chi tiết”); GLOSSARY mục Chi tiết tối đa được bổ sung câu về dòng đếm này.

## Consequences
Thuần hiển thị + một mức cap tại chỗ; đếm có thể gồm Chủ đề sau nhánh thu gọn (đúng ý “bị ẩn bởi mức”). Test thuần cho cả hai hàm trong `mindmap.test.mjs`.
