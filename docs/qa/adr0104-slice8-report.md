# QA lát 8 — Rà soát 10 preset × sáng/tối × 360/390/desktop (ADR 0104)

- Ngày: 2026-12-12. Nhánh/PR: docs-only, không sửa product code.
- Nguồn tiêu chí: ADR 0104 §4 (lát 8) + §6 (tiêu chí chấp nhận toàn đợt) + §7.4 (CTA).
- Môi trường: app local từ `origin/main` (`ca571dc`) bằng `dev-bounded.sh` (systemd unit `nextdev-3199`, MemoryMax 3G), dừng ngay sau khi kiểm. Không dùng bản live.
- Cách kiểm: Playwright/Chromium, set localStorage preset (`kwanmind.canvasStyles.v1`) × theme (`kwanmind.theme` light/dark) qua init script, chụp 360/390/desktop; tính contrast WCAG từ chính dữ liệu `BUILTIN_STYLESHEETS` trong `src/lib/builtin-stylesheets.ts` (cùng công thức cổng ADR 0042: chữ ≥7:1, đường phi chữ ≥3:1); chạy e2e floatbar/dock sẵn có để kiểm che node.

## 1. Tương phản từng preset (tính từ dữ liệu preset)

| Preset | Chữ/nodeBg | Chữ/bg | Đường line/bg | Root/bg | Đạt ≥7:1 chữ / ≥3:1 đường |
|---|---|---|---|---|---|
| bright-white | 17.74 | 17.74 | 7.58 | 14.68 | Đạt |
| warm-paper | 13.84 | 13.14 | 5.10 | 6.22 | Đạt chữ; root 6.22 (<7 nhưng root là đường/viền, cổng đường ≥3:1 đạt) |
| sky-blue | 14.34 | 12.63 | 5.69 | 7.36 | Đạt |
| forest | 12.48 | 11.25 | 5.76 | 11.25 | Đạt |
| lavender | 15.79 | 13.81 | 6.60 | 8.12 | Đạt |
| night | 13.19 | 15.44 | 10.48 | 8.58 | Đạt |
| graphite | 12.22 | 14.58 | 6.99 | 4.57 | Đạt chữ; root 4.57 (đường ≥3:1 đạt) |
| deep-teal | 11.32 | 13.95 | 7.44 | 5.00 | Đạt chữ; root 5.00 (đường đạt) |
| ember | 13.38 | 15.18 | 6.26 | 4.46 | Đạt chữ; root 4.46 (đường đạt) |
| high-contrast | 21.00 | 21.00 | 21.00 | 21.00 | Đạt |

Màu nhánh (`branchColors`, chữ trắng trên nền nhánh): thấp nhất 7.08:1 (#3f6212 forests) — mọi màu nhánh ≥7:1.

Kết luận tương phản: **không preset nào dưới cổng** — chữ node ≥11.3:1 ở cả 10 preset; đường ≥4.46:1. Các giá trị root <7:1 (warm-paper/graphite/deep-teal/ember) là viền/đường nhấn gốc, không phải chữ; vẫn trên cổng đường 3:1 — ghi nhận, không phải lỗi chặn.

## 2. Ảnh chụp & hiển thị (360 / 390 / desktop, sáng/tối)

- Cả 60 tổ hợp (10 preset × 2 theme × 3 bề rộng) chụp được; canvas đổi đúng theo preset, chrome đổi theo theme độc lập (đúng ADR 0102 §4): preset tối + theme sáng vẫn canvas tối và ngược lại.
- Preview/preset trên canvas: solid hiện nền node + viền line; fill (forest) hiện màu nhánh; outline/lines hiện viền màu nhánh trên nodeBg; singleOutline (high-contrast) đen trắng — khớp `presetPreview()` trong `builtin-stylesheets.ts`.
- Tên bản đồ ở header bị cắt bằng ellipsis một dòng ("Vietnam Through Its…") ở cả 360/desktop khi tên dài — cắt có kiểm soát, không vỡ layout, không tràn.
- Không nút nào bị tràn chữ theo chiều ngang (`scrollWidth > clientWidth`) ở cả 3 bề rộng × 20 tổ hợp preset×theme (kiểm DOM trên mọi button đang hiển thị).

## 3. Floatbar / dock không che node

- E2e sẵn có chạy lại trên bản local này đều xanh (31.7s):
  - `adr0104-slice1-labels`: nhãn floatbar nguyên vẹn một hàng ở 360px; nhãn dock không vỡ giữa từ.
  - `adr0104-slice3-dock`: dock mobile đúng một hàng (đo DOM: cao 64px gồm padding ở 360/390), Mức chi tiết + zoom nằm trong popover.
  - `adr0104-cta1-floatbar`: đúng một pill đậm, nhãn một dòng, tâm nút floatbar nằm ngoài khung node đang chọn và điểm giữa node vẫn click được ở 360px.
- Dock cao 64px nhất quán ở mọi preset/theme/bề rộng mobile — dock không phụ thuộc preset (đúng thiết kế).

## 4. Điểm từng preset (thang lát 8: đạt = contrast đạt + hiển thị đúng + không vỡ chữ)

| Preset | Điểm | Ghi chú |
|---|---|---|
| bright-white | 10/10 | Sáng nhất, vẫn 17.74:1 |
| warm-paper | 9/10 | Root 6.22:1 (đường, vẫn đạt cổng 3:1) |
| sky-blue | 10/10 | |
| forest | 10/10 | Nhánh fill ≥7.08:1 |
| lavender | 10/10 | |
| night | 10/10 | |
| graphite | 9/10 | Root 4.57:1 (đường) |
| deep-teal | 9/10 | Root 5.00:1 (đường) |
| ember | 9/10 | Root 4.46:1 (đường, thấp nhất nhóm) |
| high-contrast | 10/10 | 21:1 toàn bộ |

## 5. Lỗi / ghi nhận (không tự sửa trong lát QA này)

1. **Không phát hiện lỗi tương phản chặn (blocking).** Mọi chữ node ≥11.3:1.
2. Ghi nhận: root của ember/graphite/deep-teal/warm-paper (4.46–6.22:1) chỉ đạt cổng đường 3:1, không đạt 7:1 nếu root được dùng làm chữ ở đâu đó — hiện root dùng cho viền gốc/đường, nên chấp nhận được; PO cân nhắc nâng nếu sau này root mang chữ.
3. Ghi nhận khi chụp mobile: banner "Sample map — edit freely" trên bản đồ mẫu chiếm giữa màn hình ở 360px và che node trung tâm cho tới khi đóng bằng nút × — đây là banner onboarding bản mẫu có chủ đích đóng được, không thuộc lỗi preset; vẫn nên để PO xem lại việc banner che canvas trên mobile (ngoài phạm vi lát 8).
4. Hạn chế kiểm tra: chọn node bằng click trên mobile 360/390 trong script tự chụp bị banner mẫu + node nằm ngoài khung sau fit che khuất, nên kiểm "floatbar không che node" ở mobile dựa vào e2e CTA-1/slice-1 sẵn có (xanh) thay vì ảnh tự chụp; desktop chọn node và chụp floatbar bình thường.

## 6. Kết luận lát 8

10 preset × sáng/tối × 360/390/desktop đạt tiêu chí ADR 0104 §6 mục 5–6: đổi theme không đổi canvas, đổi preset không đổi chrome, tương phản giữ cổng ADR 0042, nhãn không vỡ, dock một hàng, floatbar không che điểm chọn (e2e xanh). Không cần sửa product code trong lát này.
