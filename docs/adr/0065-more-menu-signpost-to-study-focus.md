# ⋯ thêm một dòng chỉ đường tĩnh tới “Học và tập trung” trong Ngăn chi tiết

Status: accepted (PO lần 22 đối chiếu `origin/main@d47544e`). Amend ADR 0062 §11; hàng loại (c) theo ADR 0061 §3 (amendment: `›` chỉ ở JSX, không vào `strings.ts`).

## Decision (amend ADR 0062 §11)

| # | Quyết định | Chốt |
|---|---|---|
| 11a | Ngoại lệ hẹp | ⋯ được chứa đúng một dòng chỉ đường tĩnh `moreStudyHint` — VI `Học và tập trung: mở Ngăn chi tiết`, EN `Study & Focus: open the side panel` — cuối nhóm “Làm với Bản đồ này” (`moreGroupMap`), ngay sau “Trợ giúp”, trước đường kẻ sang nhóm file. Dòng không chứa toggle/pill/trạng thái Bật/Tắt của 3 tính năng; 3 toggle vẫn chỉ sống trong Ngăn chi tiết. |
| 11b | Hành vi bấm | `closeMore(); openRail()` rồi cuộn nhóm `study-focus-group` vào tầm nhìn và focus vào nhóm. Không dùng `toggleRail()`: Ngăn đang mở thì bấm chỉ đóng ⋯ + cuộn, không đóng Ngăn. |
| 11c | Phân loại hàng | Loại (c) mở panel (ADR 0061): `aria-haspopup="dialog"`, dấu `›` render bằng JSX `<span aria-hidden="true">›</span>` ngoài accessible name; không `aria-pressed`, không hậu tố trạng thái. |

## Consequences

- `strings.ts`: thêm `moreStudyHint` VI+EN (không chứa `›`).
- `mindmap-studio.tsx`: hàng mới sau Trợ giúp; `NotePanel.tsx`: nhóm study focus `tabIndex={-1}` để nhận focus/cuộn.
- `GLOSSARY.md`: ghi dòng chỉ đường ở mục “Làm với Bản đồ này” và “Học và tập trung”.
- E2E: ⋯ có menuitem `moreStudyHint`; bấm mở Ngăn + cuộn/focus nhóm; Ngăn đã mở thì không đóng; ⋯ vẫn không chứa toggle study (test ADR 0062 giữ nguyên).
