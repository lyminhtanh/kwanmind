# ADR 0108: Nhánh bất đối xứng cho 6 preset designer (amend ADR 0104/0107)

Status: Proposed (PO — phiên này chỉ chốt quyết định, không sửa product code)

Amend: ADR 0107 (6 preset designer `meadow-wind, lantern-night, toy-room,
headquarters, royal-twilight, steamboat-ink`, PR #445) và ADR 0104 (hệ điểm neo
trị giác/CTA: node hộp, vùng chạm ≥48px, chữ ≥7:1, đường ≥3:1). ADR 0102 giữ
nguyên: preset khoá cứng 5 trục, không custom editor, Theme × Stylesheet độc
lập (ADR 0106). ADR này **không** thêm trục thứ 6 cho người dùng chỉnh lẻ;
mọi hành vi theo nhánh dưới đây là thuộc tính khoá cứng của từng preset.

Ảnh nguồn (không đưa vào repo): bản vẽ designer 2026-12-12 gồm 6 ô map nhỏ
(trái–phải, gốc "Map" → North/Central/South → lá) mô tả: mỗi preset một họ
nhánh riêng, nhánh to-dần theo số con cháu, nhãn ngó trên đường, độ dài/số con
lệch nhau (3-1-2 trong ảnh demo). Designer hỏi có vẽ lại theo radial layout
không — §6 trả lời.

## 0. Hiện trạng đã kiểm chứng trên origin/main (b5794d9)

- **Renderer màn hình**: một SVG `.km-lines` (`pointer-events:none`) vẽ mọi
  đường nối bằng `<path class="km-line">`, đường `d` tính tại chỗ trong
  mindmap-studio (lặp `visible`, mode auto/topdown/radial/balanced → cubic
  Bézier từ mép cha tới mép con); màu nét đổi theo nhánh qua inline `stroke`
  từ `sheetAssigns`; độ dày nét là CSS dùng chung `.km-line{stroke-width:2;
  opacity:.7}` (`globals.css:93`) — **không có** độ dày theo cấp/cây, không có
  dash/wobble/taper theo preset. Liên kết chéo dùng cùng class `.x`
  (dash 5 4) — không đụng tới trong đợt này.
- **Node**: `<div class="km-node">` (theo `data-node-id`) chứa ảnh, Mầm (gốc),
  checkbox Việc, chấm Nhãn màu, Biểu tượng, Liên kết ngoài, đính kèm, text
  chính/phụ, ô sửa inline; hit-test/chọn/kéo/sửa chuột phải đều neo vào chính
  div này; kích thước từ `topicSize`/`nodeSizeFor` dùng chung màn hình +
  export. Không có variant "không hộp" nào trong model (`Topic` trong
  `types.ts:44-68` chỉ có `shape/color/icon/image/attachments/done/...`).
- **Export**: PNG sinh SVG chuỗi thuần (`buildMapSvg`, `export-image.ts`) tự
  tính lại đường nối cubic và vẽ node bằng `<path>/<text>` riêng; PDF
  (`export-pdf.ts:252-265`) lấy mẫu cubic thành polyline rồi
  `strokePolyline(..., 2, 0.7)`. Cả hai **không** đọc DOM màn hình: preview =
  export chỉ giữ được nếu geometry nhánh nằm trong một hàm thuần dùng chung
  cho cả ba đường (màn hình, PNG, PDF) — hiện màn hình tính inline trong
  component còn PNG/PDF tự tính lại, trùng công thức bằng tay.
- **Layout**: `autoLayoutOne` (`auto-layout.ts:13`) xếp cột theo node rộng
  nhất mỗi cấp (`colW`), xếp dọc theo chiều cao cây con đo được
  (`layoutY` trả `height`, cha căn giữa con đầu–cuối). Chiều cao cây con đã
  có sẵn ở đó; **chưa** nơi nào dùng số con cháu để tính độ dày nét.
- **Preset**: `BuiltinStylesheet` (`builtin-stylesheets.ts`) chỉ có
  `id/tone/colors/defaultShape/mode/branchColors`; `CanvasStyleColors` không
  có field nét nhánh. `presetPreview()` cho picker chỉ trả màu + shape của
  gốc/3 nhánh — chưa vẽ nét nào.

## 1. Phạm vi làm được ngay theo từng preset (trong renderer hiện tại)

Nguyên tắc: chỉ làm được ngay phần biểu diễn bằng **một `<path>` stroke thường
(hoặc filled path) + hoa văn phụ vẽ thêm trong cùng SVG**, dùng dữ liệu preset
hiện có cộng một field nét nhánh mới khoá cứng theo preset (xem hệ quả). Phần
cần cơ chế chưa có ghi rõ "để lại".

| Preset | Làm ngay (stroke thường) | Cần cơ chế mới / để lại |
|---|---|---|
| Meadow wind | Nét cong bezier hiện có, đổi độ dày theo cấp/cây (§4); nhãn trên shelf thuộc §2 | **Brush taper 12px→2px là filled path** (hai cạnh cubic khép kín, không phải stroke): làm được về kỹ thuật ở cả SVG lẫn PDF-polygon, nhưng là đường vẽ thứ hai phải viết ở 3 renderer — xếp lát sau (§5), lát đầu dùng fallback độ dày theo cấp như designer gợi ý |
| Lantern night | Đường võng xuống (đổi điểm điều khiển cubic cho sag theo jitter §3), nét đứt đoạn lá là `stroke-dasharray` trên cùng path — rẻ | Bead (chấm tròn giữa nét) vẽ thêm `<circle>` phụ tại điểm t≈0.5 của cubic: rẻ, cùng lát. "Dotted leaf" ở ảnh là nét đứt tới lá con — cùng cơ chế dash |
| Toy room | Nét thẳng-khúc (polyline qua khớp) thay cubic: rẻ | Khớp bóng (ball joints) là `<circle>` phụ tại điểm gãy + tại gốc nhánh: rẻ. Điều kiện: khớp không nằm đè chữ nhãn nào (kiểm ảnh audit) |
| Headquarters | Nét thẳng 1.5px: chỉ đổi độ dày — rẻ nhất | Sao giữa nét = `<circle>` nhỏ bớt tại t≈0.5 (giữ đúng nghĩa "sao ở giữa" của ảnh, không vẽ sao 5 cánh): rẻ |
| Royal twilight | Nét vàng mảnh 1.2px theo `colors.line` hiện có: chỉ đổi độ dày | Scroll curl/diamond trên nét: trang trí vẽ thêm dọc đường cong — **để lại sau**, rủi ro rối mắt/đụng nhãn cao nhất trong 6 họ |
| Steamboat ink | Nét đen 2.5px: chỉ đổi độ dày | Wobble marker (nét mực lên-xuống tay): phải rung điểm mẫu dọc cubic ở cả 3 renderer bằng jitter §3 — lát sau. Tag nghiêng thuộc §2 (nhãn nghiêng theo preset) |

Kết luận §1: 4/6 họ nét (Lantern võng+bead, Toy khớp, Headquarters thẳng+sao,
Steamboat/Royal đổi độ dày) làm bằng stroke thường + hoa văn phụ trong SVG
hiện có; taper filled-path và wobble/curl là lớp hai, không chặn lát đầu.

## 2. Biến thể "nhãn ngó trên đường" (label on the line)

Ảnh: chữ ngó trên một "shelf" cuối nhánh, đường là gạch chân chữ, không hộp —
cho mọi cấp ở Meadow và lá ở Steamboat. **Quyết định: đây là biến thể hiển thị
suy từ preset, không phải variant mới lưu trong model Chủ đề.**

- Lý do: lưu `variant` từng Chủ đề sẽ phải sửa File bản đồ, import/OPML, sao
  chép/dán, mẫu, undo/redo dữ liệu — trong khi ý nghĩa của nó là "nhìn như
  Meadow", tức thuộc về preset đang chọn (như mode fill/outline/lines của
  ADR 0107), đúng tinh thần ADR 0102 (khoá cứng theo preset). Đổi preset là
  đổi cách vẽ, không đổi dữ liệu Bản đồ — giữ bất biến ADR 0104 §6.8.
- Cơ chế vẽ: khi preset bật cờ nhãn-trên-đường, node vẫn giữ nguyên khung
  layout (`topicSize`) để slotting không đổi, nhưng nền/viền/bóng của
  `.km-node` tắt; text vẽ tại mép trên của khung, đường nối kết thúc bằng
  đoạn ngang "shelf" dưới chữ (dài theo chữ + 8px theo brief designer;
  implementer chốt bằng token `--space-*`, không hex/px ngoài hệ). Ở export,
  cùng quyết định bằng `<text>` + đoạn line trong `buildMapSvg`/PDF, dùng
  đúng `exportNodeSizes` hiện có.
- Hệ quả bắt buộc phải xử lý trong lát làm biến thể này (ghi để implementer
  không invent):
  - **Hit-test/chọn/kéo**: giữ nguyên div khung làm vùng chạm (kể cả phần
    trong suốt quanh chữ) — chọn, kéo, menu ngữ cảnh, floatbar neo theo node
    (ADR 0104 lát 2) không đổi; cấm để vùng chạm co lại theo chữ.
  - **Sửa chữ**: khi đang sửa, hiện ô sửa + nền tạm ngay tại khung đó (như
    NodeEditField hiện tại) bất kể preset — không giữ trạng thái "không hộp"
    lúc sửa.
  - **Nhãn màu/Biểu tượng/ảnh/Việc/liên kết ngoài**: các phụ kiện này hiện
    nằm trong hộp; preset nhãn-trên-đường phải **giữ chỗ** cho chúng (chấm
    Nhãn màu và Biểu tượng vẽ nhỏ ngay trước chữ; Việc/ảnh/đính kèm có mặt
    thì node đó không dùng dạng không-hộp — tự rơi về hộp như thường, báo
    bằng hình chứ không cấm). Gốc và Nhánh cấp 1 ở Meadow giữ hộp (ảnh gốc
    vẫn hộp tròn; chỉ nhánh con/lá mới không hộp) — implementer chốt theo
    ảnh, lệch phải ghi trong PR.
  - **Tương phản**: chữ nhãn-trên-đường nhưng không có nền node — cổng so
    với `colors.bg` của preset thay vì `nodeBg` (ADR 0042/0107 chỉ thêm
    trường hợp này, không nới cổng ≥7:1 chữ, ≥3:1 đường/shelf).
  - **Preview picker**: `presetPreview` phải thêm dạng nhãn này cho
    Meadow/Steamboat (chữ trên gạch) nếu không preview nói dối — cùng lát.

## 3. Jitter theo node ID (độ dài ±20%, góc ±8°)

Brief: độ lệch dài/góc theo seed ổn định từ node ID. **Chốt cách tính:**

- Seed = hàm băm thuần (deterministic, không Math.random) trên chuỗi
  `${presetId}:${topicId}:len|ang|sag` (id số của Chủ đề con + id preset), ra
  số [0,1) rồi ánh xạ tuyến tính: độ dài hệ số 0.8–1.2, góc lệch −8°..+8°,
  sag của Lantern tỉ lệ theo cùng seed. Hàm băm cụ thể do implementer chọn
  một lần trong module dùng chung và khoá bằng test (cùng input → cùng output
  trên mọi máy).
- **Ổn định qua Undo/Redo/xuất file**: jitter là hàm thuần của
  (presetId, topicId), không lưu vào File bản đồ — undo/redo khôi phục đúng
  node ID nên nét về đúng hình cũ; xuất PNG/PDF dùng cùng hàm thuần đó (cùng
  module với màn hình) nên preview = export = file xuất. Đổi preset thì nét
  đổi (đúng kỳ vọng); thêm/bớt node khác không đổi jitter của node này.
- **Không phá layout**: jitter chỉ đổi **điểm điều khiển/trạm cuối của nét
  vẽ**, không đổi vị trí khung node của layout engine (§0: `auto-layout.ts`
  giữ nguyên). Hệ số độ dài áp lên độ dài đoạn shelf/đoạn ngang cuối nhánh
  (phần trang trí tự do), không áp lên khoảng cách cha–con thật — tránh đè
  node kề. Góc ±8° áp cho đoạn shelf cuối và hướng cong, không xoay khung node.
- **Chỉnh độ dài "3-1-2" trong ảnh**: đó là số con cháu demo trong bản vẽ,
  không phải tham số; độ dài nhánh thực tế vẫn do layout quyết định, jitter
  chỉ rung quanh nó. Không thêm dữ liệu "độ dài tay" vào File bản đồ.

## 4. Độ dày nhánh theo số con cháu

Hiện trạng: nét đồng nhất 2px (`globals.css:93`, export cũng hardcode 2).
**Quyết định công thức (chốt để implementer tính, không invent thêm):**

- Cho mỗi Chủ đề con đang hiển thị, `n` = số con cháu **đang hiển thị** trong
  cây con của nó (đếm bằng quan hệ cha–con trên tập `visible`, tôn trọng
  collapsed và Chi tiết tối đa — cùng tập với layout).
- Độ dày nét của đường cha→con: `w = clamp(wMin, wBase + step * log2(1 + n), wMax)`
  trong đó bộ ba `(wMin, wBase/wMax theo họ nét)` lấy từ field nét nhánh của
  preset (preset thường: nền hiện tại 2px; Headquarters 1.5px; Royal 1.2px;
  Steamboat 2.5px như brief; Meadow dùng thang cấp thay taper ở lát đầu).
  `step` là một hằng dùng chung trong module geometry (implementer chốt một
  con số và khoá bằng test), không phải token người dùng.
- Số liệu chặn: `wMax` không vượt độ dày viền node của preset (tránh nét to
  hơn hộp); đường phải giữ cổng tương phản ≥3:1 — màu nét không đổi theo độ
  dày, chỉ dày lên nên cổng không regress.
- **Không phá slotting**: độ dày chỉ là stroke-width của nét đã vẽ; layout
  (`colW`, chiều cao cây con trong `auto-layout.ts:layoutY`) không đọc độ dày
  nên vị trí node, khoảng cột 48px và nhịp dọc giữ nguyên. Điểm duy nhất cần
  kiểm: nét dày ở gốc không tràn đè chữ nhãn kề — kiểm bằng ảnh audit lát §5,
  tràn thì giảm `wMax`, không sửa layout.
- Export PNG/PDF đọc cùng `w` từ cùng hàm thuần (thay số 2 hardcode hiện tại
  bằng giá trị hàm trả) — nếu không, preview ≠ export.

## 5. Thứ tự lát làm và điều kiện dừng

Thứ tự rủi ro tăng dần, mỗi lát một PR riêng, merge khi `test` xanh, chụp lại
audit mobile/desktop mỗi lát (theo quy ước ADR 0104 §4):

1. **Lát A — Module geometry dùng chung + độ dày theo cây + jitter cơ bản.**
   Trích phép tính đường nối (điểm neo, cubic, độ dày §4, jitter §3) thành
   hàm thuần một chỗ, màn hình/PNG/PDF/preview cùng gọi; chưa đổi hình dạng
   nét nào ngoài độ dày. *Điều kiện dừng:* PNG/PDF lệch màn hình ở bất kỳ
   mode nào (auto/topdown/radial/balanced) → dừng, sửa module trước khi đi tiếp.
2. **Lát B — Lệch độ dài/góc + nhãn-trên-đường (§2) cho Meadow và lá
   Steamboat.** *Điều kiện dừng:* nếu chữ không hộp làm mất phụ kiện
   (checkbox/ảnh/Biểu tượng không còn chỗ) hoặc cổng tương phản trên nền
   canvas trượt → rơi node đó về dạng hộp (quy tắc §2), không nới cổng.
3. **Lát C — Họ nét rẻ:** Headquarters thẳng+sao giữa, Toy khớp bóng, Lantern
   võng không đều + bead + nét đứt lá, Royal/Steamboat độ dày riêng.
   *Điều kiện dừng:* hoa văn phụ đè chữ ở mật độ lá cao (kiểm ảnh bản đồ
   demo dày) → bỏ hoa văn đó ở mật độ cao, giữ ở mật độ thấp theo ngưỡng
   implementer chốt trong PR và ghi vào ADR này khi merge.
4. **Lát D — Họ nét đắt (chỉ khi A–C xanh và ảnh audit đạt):** Meadow filled
   brush taper (thay fallback độ dày theo cấp), Steamboat wobble, Royal
   scroll curl/diamond. Đây là phần designer gọi là "fallback per-level
   widths" được chấp trước ở lát A/B; lát D chỉ thay khi filled path vẽ được
   ở cả ba renderer từ cùng module, nếu không giữ fallback và ghi rõ để lại.

Ngoài phạm vi đợt này: liên kết chéo (đường đứt `.x`), hull nhánh, radial
(§6), mọi field mới trong File bản đồ, và đổi 10 preset gốc (chỉ 6 preset
ADR 0107 có họ nét riêng; preset khác giữ độ dày 2px đồng nhất trừ §4 áp
chung không đổi màu).

## 6. Câu hỏi radial — chốt: không đổi layout mặc định

**Quyết định: preview radial trong bản vẽ designer chỉ là tham chiếu hình
nhánh; sản phẩm giữ Bố cục tự động trái–phải làm mặc định cho cả 6 preset
này. Không preset nào ép Bố cục tỏa tròn.**

Căn cứ: (a) radial đã là một lựa chọn Bố cục riêng của từng Bản đồ
(GLOSSARY "Bố cục tỏa tròn", ADR 0035) — ép theo preset sẽ phá bất biến
"Stylesheet không vào File bản đồ" của ADR 0102 và làm Bản đồ cũ tự đổi bố
cục khi đổi preset; (b) ảnh designer vẽ map 3 cấp nhỏ nên dáng tỏa nhìn gọn,
nhưng trên bản đồ thật radial đã có giới hạn va chạm xuyên cung ở vòng sâu
đã ghi trong GLOSSARY; (c) người dùng vẫn tự chọn radial cho Bản đồ bất kỳ
như hiện tại, và khi đó họ nét của preset vẫn áp (geometry dùng chung ở lát A
phải chạy đúng cả ở mode radial). Nếu sau này có số liệu người dùng thật muốn
preset gợi ý bố cục, xét lại bằng ADR riêng — không đổi trong đợt này.

## Tiêu chí chấp nhận đo được (toàn đợt)

1. Cả 6 preset hiện đủ họ nét đã chốt ở §1 trên màn hình, PNG và PDF giống
   nhau từng nét (kiểm bằng ảnh export của cùng một Bản đồ demo 3 cấp ở mỗi
   preset); preset khác không đổi hình.
2. Độ dày nét của cùng một nhánh giống hệt ở màn hình/PNG/PDF và tăng theo
   `n` (§4); layout không đổi một pixel vị trí node so với trước lát A.
3. Jitter ổn định: tải lại trang, Undo/Redo, đổi máy (cùng File bản đồ) → nét
   của mỗi node giống hệt; thêm node mới không đổi nét node cũ (test hàm băm).
4. Nhãn-trên-đường: chọn/kéo/sửa chữ/menu ngữ cảnh/floatbar vẫn hoạt động trên
   node không hộp; node có Việc/ảnh tự rơi về dạng hộp; tương phản chữ ≥7:1
   trên nền canvas, shelf ≥3:1 (`contrast.test.mjs` xanh với trường hợp mới).
5. Toàn bộ test hiện có xanh (đặc biệt contrast, token-parity, builtin
   đếm 16 preset) và không hex literal mới ngoài dữ liệu preset/`tokens.css`.

## Hệ quả

Thêm một field nét nhánh khoá cứng vào `BuiltinStylesheet` (vd `branchStyle`
gồm họ nét, độ dày nền, cờ nhãn-trên-đường theo cấp) — thuộc dữ liệu preset
như ADR 0107, không vào File bản đồ, không thêm nút chỉnh lẻ nào (ADR 0102
giữ nguyên). Chi phí thật nằm ở module geometry dùng chung: màn hình hiện
tính nét inline trong component, PNG/PDF tự tính — lát A là lát bắt buộc
trước mọi trang trí, nếu không mỗi họ nét phải viết ba lần và sẽ lệch.
Đánh đổi chủ đích: thứ tự lát (§5) chấp nhận bản fallback (độ dày theo cấp,
chưa taper/wobble/curl) trông gần ảnh designer nhưng chưa đủ "tay vẽ" — PO
duyệt ảnh từng lát để quyết có đi tiếp lát D hay dừng ở lát C.
