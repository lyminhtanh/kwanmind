# Spec — Menu ngữ cảnh (Context menu, ADR 0049)

## Hành vi / Behaviour
- Chuột phải, long-press cảm ứng ≥500ms (di chuyển ≤10px), Shift+F10 hoặc phím Menu mở cùng một danh sách lệnh: trên canvas là floatbar ⋯ (component dùng chung `NodeActionsMenu`, neo con trỏ + kẹp viewport); ở Thư viện là menu ⋯ sẵn có của đúng hàng đó (`openMenuKey`).
- Node được chọn trước khi mở (giữ multi-selection nếu node thuộc vào đó); vùng trống (ADR 0050) mở menu riêng hai mục (Thêm Chủ đề con / Vừa khung), mục thêm ẩn khi locked; node đang sửa không mở menu nào. Hàng "Chưa vào thư mục" không có menu.
- Đóng: Esc (focus về node/hàng), click scrim, chọn mục, chuột phải lại cùng đối tượng (toggle), chuột phải đối tượng khác, pan/kéo/lasso/zoom/cuộn/resize/mất focus cửa sổ.
- Mở bằng phím: focus mục đầu, ↑↓/Home/End/Enter/Esc theo chuẩn menu.
- Ô nhập text (input/textarea/select/contentEditable) không bao giờ bị chặn — menu text gốc nguyên vẹn, kể cả long-press.
- Bản đồ locked: menu vẫn mở, mục ghi đè disabled. Trình chiếu: không menu. Dàn ý: ngoài phạm vi.

- Right-click, touch long-press ≥500ms (≤10px movement), Shift+F10 or the Menu key open one shared command list: on the canvas the floatbar ⋯ (shared `NodeActionsMenu` component, cursor-anchored and viewport-clamped); in the Library the row's existing ⋯ menu (`openMenuKey`).
- The node is selected before opening (multi-selection kept when it contains the node); empty canvas (ADR 0050) opens a separate two-item menu (Thêm Chủ đề con / Vừa khung) with the add item hidden while locked; the node being edited never opens either menu. The "Not in a folder" root row has no menu.
- Closes on: Esc (focus back to node/row), scrim click, item click, right-click again on the same target (toggle), right-click another target, pan/drag/lasso/zoom/scroll/resize/window blur.
- Keyboard-open focuses the first item; ↑↓/Home/End/Enter/Esc follow menu conventions.
- Text inputs (input/textarea/select/contentEditable) are never intercepted — the native text menu stays intact, including under long-press.
- Locked map: menu opens with mutating items disabled. Presentation: no menu. Outline: out of scope.

## Chấp nhận / Acceptance
- E2E: right-click a canvas node → shared menu at cursor with viewport clamp; right-click a Library row → its ⋯ menu at the row (map/folder not toggled); empty canvas opens the two-item menu (add-child creates+edits, no paste item, Esc closes; touch long-press ≥500ms opens it, a drag pans instead) and the editing node opens nothing; Esc/scrim/pan/zoom close; long-press opens on touch; input fields keep the native menu.
- Gates: typecheck, lint, unit, e2e subset, build; live page 200.
