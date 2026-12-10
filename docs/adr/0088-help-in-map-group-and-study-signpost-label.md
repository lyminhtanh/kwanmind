# ADR 0088: Trợ giúp về đúng nhóm “Làm với Bản đồ này”; dòng chỉ đường nói rõ đích đến

Status: accepted (EU vòng 3 luồng 7, điểm 1+2). Amends ADR 0062 §14 / ADR 0065 §11a về vị trí và nhãn, không đổi hành vi mở Ngăn chi tiết tới mục “Học và tập trung” (cuộn + focus `study-focus-group` hiện có).

## Quyết định

1. Hàng **Trợ giúp** (`t.help`) chuyển từ nhóm “Học và tập trung” trong menu ⋯ về cuối nhóm **“Làm với Bản đồ này”** (`moreGroupMap`), đúng như GLOSSARY.md:29 đã chốt. Nhóm “Học và tập trung” trong ⋯ chỉ còn dòng chỉ đường và hàng “Đọc to Chủ đề đang chọn” (ADR 0077); không xoá chức năng nào.
2. Hai hàng cùng mở Ngăn chi tiết được phân biệt bằng nhãn: hàng toggle ở nhóm “Xem màn hình” giữ nguyên “Ngăn chi tiết” + pill Bật/Tắt (`railToggle`, `aria-pressed`); hàng chỉ đường đổi nhãn thành **“Học và tập trung: mở Ngăn chi tiết tới mục Học và tập trung”** (VI) / **“Study & Focus: open the side panel to Study & Focus”** (EN) — khóa `moreStudyHint` trong `strings.ts`. Hàng này mở thẳng tới mục Học và tập trung trong Ngăn (hành vi cuộn/focus sẵn có của ADR 0065), không phải toggle, không đóng Ngăn khi đã mở.

## Hệ quả

- E2E `mindmap.spec.ts` (test ADR 0065): dùng nhãn chỉ đường mới và kiểm thứ tự DOM: “Làm với Bản đồ này” < “Trợ giúp” < tiêu đề “Học và tập trung”.
- GLOSSARY.md:29 cập nhật nguyên văn nhãn `moreStudyHint` mới.
