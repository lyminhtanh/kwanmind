# ADR 0114: Toy room khớp nối chéo + Headquarters orb/sao gốc — sửa theo audit 2026-12-12

Amend ADR 0108 §5 lát C cho hai preset Toy room và Headquarters, theo audit
`audit-stylesheets-2026-12-12/B-toy-headquarters/report.md` (Toy 4/10, HQ 6/10
trên live) và mockup designer. Mọi quyết định ở đây khoá cứng theo preset
(`branchStyle`), không vào File bản đồ (ADR 0102 giữ nguyên); field preset mới
đều optional nên preset cũ/ID cũ tương thích ngược.

## 1. Toy room: jointed arms thay elbow 90°

Geometry dùng chung (`connectorGeometry`, family `toy`):

- Bỏ polyline 4 điểm `[p0,p1,p2,p3]` (góc vuông đứng→ngang) — đó là elbow của
  mockup cubic, không phải khớp đồ chơi.
- Mỗi nhánh nay là `[p0, knee, p3]` (hai đoạn thẳng chéo) hoặc `[p0, p3]`
  thẳng. ~30% nhánh thẳng không knee, chọn theo hash seed `presetId:topicId:straight`
  — đúng tinh thần mockup "vài nhánh thẳng, vài nhánh gãy".
- Knee: điểm chia `t` ∈ [0.25, 0.75] theo seed `kneeT` (nhân độ dài jitter
  ±20%), lệch vuông góc theo seed `kneeAmp`/`kneeSign` (10–26% độ dài cạnh,
  nhân `jitter.len`), rồi xoay lệch `jitter.angDeg` (±8°, §3). Góc khúc gãy
  không lặp vì cả 4 seed đều theo node ID; ổn định qua tải lại/undo/export
  như §3.
- Ball joint: chỉ một chấm tại knee (trước đây chấm ở cả gốc và hai elbow),
  màu vàng preset `jointColor: #f6c453`, bán kính `max(3.5, width×1.7)`
  (trước: `max(3, width×1.6)` màu cạnh). Nhánh thẳng không có joint.
- Độ dày: gốc→cấp 1 là 4px, cấp sâu hơn 3px, cộng thưởng theo subtree
  `0.35×log2(1+n)×0.15` trần +0.5 — rẻ vì `branchWidth` (§4) đã dùng chung ở
  cả ba renderer; không đổi công thức các preset khác.
- Pill mọi cấp và màu nhánh giữ nguyên (đã ĐẠT trong audit).

## 2. Headquarters: orb gốc, sao chỉ ở cạnh gốc

- Gốc: preset thêm `orbRoot: true`; studio thêm class `km-node--orb` cho Chủ
  đề gốc khi preset bật cờ này: `border-radius: 50%`, nền radial-gradient từ
  `--node-bg` xuống `--bg`, glow `box-shadow` bằng `--edge`/`--root`.
  **Giới hạn ghi rõ:** hình chữ nhật layout (kích thước Chủ đề) không đổi —
  sizing là preset-blind ở tầng layout/export nên orb là hình của chính hộp
  gốc (ellipse tròn theo hộp), không ép hộp vuông; nhãn gốc rất dài vẫn đọc
  được thay vì bị cắt. Export PNG/PDF giữ hộp gốc thường (chưa có orb) —
  chấp nhận lệch này như các giới hạn ADR 0107, ghi ở đây thay vì giả vờ đạt.
- Sao: chỉ còn ở cạnh gốc→cấp 1 (`childDepth === 1`); cấp sâu không sao
  (mockup chỉ đánh dấu cạnh gốc). Vị trí dọc cạnh theo `jitter.len`
  (t ∈ 0.4–0.6) thay vì luôn giữa cạnh; phần lệch vuông góc `r+3` giữ nguyên.
- Phá quạt đều: neo của cạnh thẳng dịch dọc theo cạnh nút cha/con theo seed
  `a0`/`a1` (±32% cạnh, vẫn nằm trên hộp nút) nên góc mỗi cạnh lệch theo node
  ID mà không rời nút và không đổi vị trí layout. Radial neo ở tâm nên không
  dịch.
- Cạnh gốc→cấp 1 giữ màu trung tính `#6F6BB0` (`neutralRootLine`, đã có);
  nét thẳng mảnh 1.5px giữ nguyên.

## 3. Tương phản & mobile

- Cổng hiện có của repo không đổi: chữ ≥7:1 trên nền/và trên Chủ đề mọi cấp,
  đường ≥3:1 (`styleSheetPassesContrast` + test). Cả hai preset phải xanh lại
  sau thay đổi này; không nới cổng.
- Mobile: geometry theo toạ độ bản đồ tuyệt đối nên fit/zoom giữ nguyên;
  kiểm chứng bằng ảnh 360px trong PR này.

## Hệ quả

Cập nhật GLOSSARY mục Bảng phong cách nếu wording đổi (không đổi). Test:
`branch-geometry.test.mjs` (knee thẳng/gãy theo seed, cấm elbow 90°, độ dày
4/3px, sao chỉ depth 1, neo trên cạnh). Ba renderer (màn hình/PNG/PDF) dùng
chung `connectorGeometry` nên joint vàng/sao/màu trung tính nhất quán; orb
chỉ ở màn hình như ghi ở §2.
