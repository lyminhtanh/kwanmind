# Desktop labels + canvas commands on surface (ADR 0056–0057, compact top bar ADR 0060)

## Behavior
- ADR 0060 compact header (6 clusters): `[≡ Thư viện + tên]` `[Map|Outline]` `[Cloud icon+dot, aria-label full]` `[Assistant]` `[Trình bày]` `[⋯]` (+ chip "Đang khóa" clickable when locked, all widths). No sprout brand, no cloud short label, no lock/focus/rail header buttons — those live in ⋯ (Xem màn hình: Bố cục row → Hiển thị, Ngăn chi tiết `aria-pressed`, Chế độ tập trung + tip; Làm với Bản đồ này: Khóa/Mở khóa). Remaining header icon labels (Thư viện/Assistant/⋯) follow the 0056 thresholds: ≥1100px container / Easy Read. Mobile ≤480 keeps ADR 0058.
- "Trình bày" is a text button in the header immediately before ⋯; removed from the ⋯ → "Làm với Bản đồ này" group (command palette keeps `present`).
- Zoom −/+ with a percent readout sits in the main dock beside Vừa khung/Về gốc on desktop ≥900px; the dock ⋯ zoom popover remains below 900px.
- "Bố cục" (ADR 0060, supersedes 0056 #4): ⋯ row "Bố cục: {hiện tại} ›" in Xem màn hình opens the Hiển thị subpage where the layout segmented control lives at every width. Full descriptions (ADR 0059) show in that subpage.
- Welcome line: "Nhấp đúp vào chữ để sửa · Nhấp đúp chỗ trống để thêm ý" (EN mirrored). Edit hint: "Esc để xong" only. Touch hints (long-press/double-tap) only on `pointer: coarse`.
- Focus button tooltip states its scope: "Tập trung — ẩn giao diện, vẫn sửa được".

## Verification
- E2E `desktop-labels.spec.ts` at 900px (primary labels, Zoom/Bố cục desktop positions, no header overflow), 1000px (primary visible, secondary hidden) and 1280px viewports.
- Strings VI/EN updated in step (`strings.ts`); typecheck enforces parity.
