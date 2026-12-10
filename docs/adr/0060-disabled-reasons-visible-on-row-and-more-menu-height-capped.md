# 0060 — Lý do bị tắt hiện trên chính hàng lệnh; popover ⋯ có trần chiều cao

Status: accepted (PO ⋯-3; implemented in `fix/more-menu-density`). Nguồn: PO `result.txt` đối chiếu `origin/main@b24d6d8`. Bổ sung ADR 0055 (menu ⋯ 3 nhóm + trang con Hiển thị) và ADR 0051 (pattern `blockedReason` của PR #90).

## Context

- `Expand all` mờ khi không còn node collapsed trong phạm vi level xem được; `Collapse all` mờ vì hai lý do khác nhau (gốc đã thu gọn / bản đồ chưa có nhánh con). Cả hai dùng `<button disabled>` thuần: không focus được, không tooltip trên cảm ứng, và lý do đúng về nghiệp vụ không hiển thị ở đâu cả.
- Menu ⋯ có 13 mục (rộng) / 17 mục (hẹp); `.km-pop` không có `max-height`/`overflow` nên popover mọc tự do, tràn viewport dưới trên màn hình thấp và che giữa canvas.

## Decision — bảng chốt PO

| # | Quyết định | Cách làm |
|---|---|---|
| 1 | Lý do mờ hiện ngay trên hàng lệnh bị tắt | Hậu tố muted cạnh nhãn khi disabled: `Mở rộng tất cả — đã mở hết`, `Thu gọn tất cả — đã thu gọn hết` / `— bản đồ chưa có nhánh`. Đồng thời `title` chứa cùng lý do và `aria-label`/`aria-describedby` chứa lý do cho screen reader. Không tooltip-only, không footnote cuối menu. |
| 2 | Bỏ `disabled` thuần → `aria-disabled` + vẫn focus/click được | Theo pattern `NodeActionsMenu` (PR #90/ADR 0051). Click hàng đã tắt: không đóng menu, không thực thi lệnh. Palette ⌘K: hàng vẫn chọn bằng phím, lý do hiện cạnh tên lệnh, Enter không chạy lệnh. |
| 3 | Không giấu lệnh; thu gọn bằng submenu cấp 2 | Ba toggle tùy chọn (Pomodoro, TTS, Due) gộp vào hàng `Công cụ phụ trợ ›` mở trang con trong cùng popover với nút Back, giống trang Display (ADR 0055). Lệnh thao tác bản đồ và xuất file ở lại trang chính, mọi lệnh tới được trong đúng 1 lần bấm thêm. |
| 4 | Giữ Export PNG/PDF/File ở trang chính | Không gộp — đây là nhóm File ngắn, tần suất dùng thật. |
| 5 | Trần chiều cao + cuộn trong popover | `.km-pop` thêm `max-height: min(calc(100dvh - 120px), 640px)`, `overflow-y: auto`, `overscroll-behavior: contain`; áp cho cả trang Display và trang Công cụ phụ trợ. Hàng đang focus tự cuộn vào tầm nhìn theo hành vi mặc định của trình duyệt. |
| 6 | Phân biệt 2 lý do của Collapse | Chuỗi riêng: chưa có nhánh con → `noBranchesYet`; gốc đã thu gọn → `alreadyCollapsed`. |

## Rejected

- Title-only: vô hình trên cảm ứng (đa số người dùng mobile).
- Footnote cuối menu: tách rời khỏi hàng bị tắt, không ai đọc.
- `disabled` thuần: hàng biến mất khỏi vòng focus — người dùng bàn phím không bao giờ "gặp" lý do.
- Ẩn lệnh sau "More" lồng nhau lần 2: bấm-sâu giết khả năng khám phá của người mới.

## Consequences

- `strings.ts`: thêm `alreadyExpanded`, `alreadyCollapsed`, `noBranchesYet`, `extraTools` VI+EN.
- `mindmap-studio.tsx`: `morePage` thêm `"tools"`; hàng Expand/Collapse dùng `aria-disabled` + hậu tố lý do; palette truyền `disabledReason`; Esc/scrim ở trang Công cụ phụ trợ lùi một bước, focus về hàng `Công cụ phụ trợ`.
- `CommandPalette.tsx`: bỏ `disabled` thuần, hiển thị `disabledReason` cạnh nhãn, click/Enter trên lệnh đã tắt không chạy và không đóng palette.
- `globals.css`: `.km-pop` có trần chiều cao + cuộn nội bộ; `.km-disabledreason` dùng token `--muted`/`--text-sm`.
- E2E: kiểm hàng disabled vẫn focus được, click không đóng menu, popover không tràn viewport ở chiều cao 600px, submenu Công cụ phụ trợ + Back/Esc, palette hiện lý do.

## Amendment (PO plain wording, 2026-12-10)
Chỉ đổi nhãn hàng trang con ⋯: "Công cụ phụ trợ" → "Hẹn giờ • Nghe đọc • Nhắc hạn ›" (VI) / "Timer • Read aloud • Reminders ›" (EN). Không đổi cấu trúc submenu, popover, hay lệnh bên trong (ADR 0055 giữ nguyên).
