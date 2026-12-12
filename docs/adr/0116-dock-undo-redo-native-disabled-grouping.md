# 0116 — Dock Undo/Redo dùng `disabled` thật; nhóm nút dock desktop gom theo cụm

- Trạng thái: accepted (2026-12-12, audit B-bottombar mục 1/6)
- Sửa đổi: ADR 0048/0060/0067 (dock), GLOSSARY "Nút bị chặn" (phạm vi hẹp xuống dưới)

## Bối cảnh

Audit B-bottombar (IBM Carbon) chỉ ra: Undo/Redo trên dock mờ 0,45 nhưng vẫn
focus/bấm được (`aria-disabled`, không `disabled`) — screen reader không báo
disabled, người dùng bấm vào là im lặng. Audit cũng ghi desktop dock chen cụm
Short/Details/Full giữa Redo và Zoom.

## Quyết định

1. **Undo/Redo của dock dùng `disabled` thật** khi stack rỗng: không bấm được,
   ra khỏi tab order. Lý do vẫn tới được người dùng qua `aria-label`
   ("Hoàn tác — Chưa có gì để hoàn tác …") và `title`. Bỏ cơ chế bấm-vào-để-đọc
   dòng `.km-dock-blocked` cho hai nút này.
2. Quy ước GLOSSARY "Nút bị chặn" (`aria-disabled`, vẫn focus được để đọc lý do)
   **giữ nguyên cho các nút bị chặn khác** (menu ⋯, nhánh tiếp theo…). Chỉ
   Undo/Redo của dock đổi sang `disabled` thật vì đây là hành động lịch sử
   toàn cục, trạng thái hết-cấp-là-điều-bình-thường chứ không phải lỗi ngữ cảnh.
3. **Thứ tự nhóm dock (mọi cỡ ≥480px)**: [Undo, Redo] | [Fit, Zoom−, %, Zoom+]
   hoặc [Fit, ⋯ Zoom] | [Short, Details, Full] | [Root, Hide toolbar].
   Cụm Mức chi tiết chuyển xuống cuối nhóm zoom, không còn chen giữa Redo và Zoom.
4. Popover Zoom mở rộng (mobile) hiện % hiện tại (đã có) và thêm bước nhảy
   "Vừa khung" + "100%".
5. Khi popover Zoom mở, onboarding card/bar bị ẩn và dock nâng `z-index` trên
   sheet — dock không bao giờ bị phủ kín bởi onboarding/panel khi đang mở Zoom.
6. Nhãn dock tăng một token (`--text-sm`, 13px). 17px cho mọi nhãn dock phá
   dock một hàng ở 360px (7 nút ≥48px + nhãn dài) nên không áp ở dock;
   ngưỡng 17px giữ cho thân bài/nút chính theo hồ sơ người dùng lớn tuổi.

Dock thu gọn ở màn hẹp vẫn ẩn Undo/Redo khi disabled (ADR 0104 lát 3) — đó là
trạng thái người dùng tự thu gọn, không phải dock chính.
