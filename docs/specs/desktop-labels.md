# Desktop labels + canvas commands on surface (ADR 0056–0057)

## Behavior
- Header icon labels (`.km-top .km-easy-label`): visible ≥1100px, hidden 900–1099px and <900px (tooltip remains); Easy Read always shows them. Dock/presentation labels unaffected.
- "Trình bày" is a text button in the header immediately before ⋯; removed from the ⋯ → "Làm với Bản đồ này" group (command palette keeps `present`).
- Zoom −/+ with a percent readout sits in the main dock beside Vừa khung/Về gốc on desktop ≥900px; the dock ⋯ zoom popover remains below 900px.
- "Bố cục" is a text button with a layout menu beside the Bản đồ/Dàn ý segment on desktop ≥900px; removed from the Hiển thị subpage on desktop (kept there below 900px).
- Welcome line: "Nhấp đúp vào chữ để sửa · Nhấp đúp chỗ trống để thêm ý" (EN mirrored). Edit hint: "Esc để xong" only. Touch hints (long-press/double-tap) only on `pointer: coarse`.
- Focus button tooltip states its scope: "Tập trung — ẩn giao diện, vẫn sửa được".

## Verification
- E2E `desktop-labels.spec.ts` at 1280px and 1000px viewports.
- Strings VI/EN updated in step (`strings.ts`); typecheck enforces parity.
