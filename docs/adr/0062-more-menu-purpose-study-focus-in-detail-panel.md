# ⋯ chỉ giữ lệnh màn hình/Bản đồ/file; 3 toggle tính năng chuyển sang Ngăn chi tiết “Học và tập trung”

Status: accepted (PO decision ⋯-1; implemented in `feat/more-menu-purpose`). Amend ADR 0055 §4 + Rationale; bổ sung §11–12 cho ADR 0055; thay phần trang con công cụ của ADR 0060 (mật độ menu) và vị trí toggle của ADR 0061 (toggle pill trong ⋯). Nguồn: `result.txt` PO đối chiếu `origin/main@b24d6d8` sau PR102 (ADR 0055).

## Context

- ADR 0055 xếp 3 toggle bật package tùy chọn (Hẹn giờ tập trung, Giọng đọc Chủ đề, Nhắc hạn Việc) vào “Làm với Bản đồ này” vì là cài đặt trong app, và giữ hàng “Trợ lý vẽ bản đồ” trùng nút header.
- PO chốt lại mục đích: ⋯ chỉ giữ lệnh vận hành màn hình / Bản đồ hiện tại / file ra vào. Ba toggle không phải lệnh trên Bản đồ mà theo Chủ đề/Việc đang chọn trong Ngăn chi tiết.

## Decision (amend ADR 0055)

| # | Quyết định | Chốt |
|---|---|---|
| 11 | Ba toggle rời ⋯ | Hẹn giờ tập trung, Giọng đọc Chủ đề, Nhắc hạn Việc chuyển sang mục mới **“Học và tập trung”** (EN *Study & Focus*, khóa `moreGroupStudy`) trong Ngăn chi tiết. Không giữ bản sao trong ⋯ (kể cả trang con “Hẹn giờ • Nghe đọc • Nhắc hạn ›” của ADR 0060), không thêm nút header. |
| 12 | Hành vi toggle không đổi | Mẫu `<tên glossary>: Bật/Tắt` + `aria-pressed`; khóa/tên giữ nguyên; `featureLoadError`/`pomodoroLoadError` chuyển theo mục mới. Nhắc hạn Việc giữ cả hai bước: ghi localStorage `DUE_MANIFEST.storageNamespace` rồi `toggleFeature(DUE_MANIFEST)`. |
| 13 | “Trợ lý vẽ bản đồ” trong ⋯ | Bỏ hàng trùng; đường chính thức là nút header `Trợ lý` (mọi breakpoint) + lệnh palette. |
| 14 | Phần còn lại của ⋯ không đổi | Giữ nguyên 3 nhóm + khóa tên cũ (`moreGroupView`/`moreGroupMap`/`moreGroupFile`), state `morePage`, trang con Hiển thị, thứ tự và điều kiện `narrow480`. “Trợ giúp” ở cuối nhóm “Làm với Bản đồ này”. Mục file giữ đầu nhóm, cuối menu, sau đường kẻ. |
| 15 | Không đổi | Nhãn nút ⋯ “Xem thêm”; không đưa “Xuất bản trang web tĩnh” (palette) vào ⋯ hay mục mới. |

## Rationale

- Toggle bật package tắt-mặc-định (ADR 0027/0045/0047) gắn ngữ cảnh chọn Chủ đề/Việc ở Ngăn chi tiết: Giọng đọc đọc Chủ đề đang chọn, Hạn gắn vào Việc ngay trong Ngăn, Hẹn giờ phiên gắn Chủ đề lúc bắt đầu. Menu ⋯ toàn cục không có ngữ cảnh đó.
- Bỏ hàng Trợ lý trùng làm ⋯ gọn đúng mục đích; header đã là đường chính thức.

## Consequences

- `strings.ts`: thêm `moreGroupStudy` VI+EN; 3 khóa nhóm cũ nguyên vẹn.
- `mindmap-studio.tsx`: bỏ 3 toggle + lỗi tải + hàng Trợ lý khỏi ⋯; truyền `studyToggles`/`studyLoadError` vào `NotePanel`.
- `NotePanel.tsx`: mục “Học và tập trung” với 3 nút `data-testid="study-toggle-*"` (`aria-pressed`, chiều cao `--control-min`).
- `GLOSSARY.md`: sửa định nghĩa “Làm với Bản đồ này” (bỏ 3 toggle + Trợ lý), thêm mục “Học và tập trung” (Avoid: Pomodoro, Zen).
- E2E: ⋯ không còn 3 toggle và hàng Trợ lý; Ngăn chi tiết có mục Học và tập trung với 3 toggle đúng trạng thái; thứ tự còn lại không đổi.
