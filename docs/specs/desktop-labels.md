# Desktop labels + canvas commands on surface (ADR 0056–0057, compact top bar ADR 0060, layout row + cloud badges ADR 0064)

## Behavior
- ADR 0062 compact header: `[≡ Thư viện + tên]` `[Map|Outline]` `[Cloud icon+dot(+chữ ngắn khi bẩn/lỗi ≥900px, ADR 0064), aria-label full]` `[Assistant]` `[Trình bày]` `[⋯]` (+ chip "Đang khóa" clickable when locked, all widths). No sprout brand, cloud chữ ngắn chỉ khi dirty/failed/relogin ở ≥900px (sạch không chữ), no lock/focus/rail header buttons — those live in ⋯ (Xem màn hình: Bố cục row → Hiển thị, Ngăn chi tiết `aria-pressed`, Chế độ tập trung + tip; Làm với Bản đồ này: Khóa/Mở khóa). Remaining header icon labels (Thư viện/Assistant/⋯) follow the 0056 thresholds: ≥1100px container / Easy Read. Mobile ≤480 keeps ADR 0058.
- "Trình bày" is a text button in the header immediately before ⋯; removed from the ⋯ → "Làm với Bản đồ này" group (command palette keeps `present`).
- Zoom −/+ with a percent readout sits in the main dock beside Vừa khung/Về gốc on desktop ≥900px; the dock ⋯ zoom popover remains below 900px.
- "Bố cục" (ADR 0062, supersedes 0056 #4; amend 0064): ⋯ row in Xem màn hình — bold "Bố cục" label left, current value right-aligned muted, one `›` at far edge (accessible name "Bố cục: {giá trị}") — opens the Hiển thị subpage where the layout segmented control lives at every width. Full descriptions (ADR 0059) show in that subpage.
- Cloud badges (ADR 0064, amend 0048/0062): at ≥900px viewport a dirty/failed/relogin cloud shows dot + short text ("Chưa lưu" / "Lỗi lưu" / "Đăng nhập lại", EN "Not saved" / "Save failed" / "Sign in again") without hover; clean/unlinked stay icon-only, saving keeps dot+icon only. Full `cloudStatusLabel` stays in aria-label/title.
- Welcome line: "Nhấp đúp vào chữ để sửa · Nhấp đúp chỗ trống để thêm ý" (EN mirrored). Edit hint: "Esc để xong" only. Touch hints (long-press/double-tap) only on `pointer: coarse`.
- Focus button tooltip states its scope: "Tập trung — ẩn giao diện, vẫn sửa được".

## Verification
- E2E `desktop-labels.spec.ts` at 900px (primary labels, Zoom/Bố cục desktop positions, no header overflow), 1000px (primary visible, secondary hidden) and 1280px viewports.
- Strings VI/EN updated in step (`strings.ts`); typecheck enforces parity.
