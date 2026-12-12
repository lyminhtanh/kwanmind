# ADR 0110: Hình dạng Chủ đề theo preset khi chưa chọn riêng — `shape` rỗng là “theo preset”, không đóng dấu lúc tạo

Status: Proposed (PO/docs-only — phiên này không sửa product code)

Phản ánh của người dùng: “Các chủ đề (preset/Stylesheet) không tạo đúng hình dạng node như design”. Bằng chứng orchestrator đã thấy trên `origin/main`: `BuiltinStylesheet.defaultShape` chỉ được dùng lúc tạo Chủ đề mới (`addTopic`/`commitEditAddSibling`/`commitEditAddChild` trong `mindmap-studio.tsx`), Chủ đề đã có giữ hình đã lưu trong `Topic`; preview picker dùng `defaultShape` nên ảnh preview đúng design còn bản đồ thật thì không.

ADR này chốt hướng sửa và giá trị `defaultShape` đúng cho từng preset designer. Nó amend ADR 0102 (mục “Hình mặc định cho Chủ đề tạo mới”) và ADR 0107 (mapping `defaultShape` cho 6 preset designer); ADR 0108 (nhánh bất đối xứng) giữ nguyên — ADR này không đổi hình dạng đường nối/nhãn-trên-đường của ADR 0108, chỉ đổi nguồn của hình hộp Chủ đề.

## 0. Hiện trạng đã kiểm chứng trên `origin/main` (`940cfaf`)

### 0.1 Shape lưu ở đâu, mặc định khi thiếu

- Kiểu: `Topic.shape?: TopicShape | null` (`src/lib/types.ts`), `TopicShape = "rounded" | "rect" | "pill"` từ `TOPIC_SHAPE_IDS`. **Optional và nullable**: thiếu/`null` = chưa có lựa chọn riêng.
- File bản đồ: field tuỳ chọn `s` (GLOSSARY “Hình dạng”); giá trị lạ/lỗi bị bỏ và báo khi nhập (`SkippedShape`, ADR 0034).
- Mặc định khi thiếu hiện nay: **luôn là `rounded`**, không phải preset. `topicShapeRadius(w,h,shape)` (`src/lib/mindmap.ts:55`): `rect → 0`, `pill → min(w,h)/2`, còn lại (kể cả `null`) → `min(NODE_RADIUS=14, w/2, h/2)`. Trên màn hình, CSS `.km-node` dùng `border-radius: var(--radius-node)` = **14px** (`tokens.css:94`), `.km-node--rect` = 0, `.km-node--pill` = 999px (+14px padding hai đầu); root dùng `--radius-node-root` = 18px, leaf `--radius-node-leaf` = 12px (ADR 0104 lát 4).

| Shape | Bán kính export (PNG/PDF, `topicShapeRadius`) | Bán kính màn hình (CSS) |
|---|---|---|
| `rounded` (và `null` hiện nay) | 14px (chặn bởi `w/2`,`h/2`) | 14px (root 18px, leaf 12px) |
| `rect` | 0 | 0 |
| `pill` | `min(w,h)/2` (tròn hết theo chiều nhỏ) | 999px |

Chỉ có đúng 3 mức bo này trong hệ thống; không có token bo-góc-theo-preset nào (ADR 0107 đã ghi giới hạn này).

### 0.2 Render đọc shape từ đâu

- **Màn hình**: `mindmap-studio.tsx:4056` — class theo `n.shape` đã lưu trong `Topic` (`rect → km-node--rect`, `pill → km-node--pill`, còn lại không class phụ = rounded). Không đọc `defaultShape` của preset đang chọn.
- **Tạo mới**: `newTopicShapeRef.current = activePreset.defaultShape` (`mindmap-studio.tsx:265`), truyền vào `addTopic(..., shape)` từ `commitEditAddSibling(defaultShape)`/`commitEditAddChild(defaultShape)` (`:4177-4178`) và nút thêm con (`:4649`). `addTopic` ghi thẳng `shape: shape ?? null` vào `Topic` (`mindmap.ts:131`). Tức là Chủ đề tạo trong app từ nay **mang hình đóng dấu của preset lúc tạo**, không còn “chưa chọn”.
- **Preview picker**: `mindmap-studio.tsx:3560-3577` vẽ node preview với `pv.shape` lấy từ `presetPreview()` — chính là `defaultShape` của preset đó. Preview vì thế luôn đúng design trong khi bản đồ thật (Chủ đề đã tồn tại, hoặc nhập từ file/mẫu với `shape: null`) thì không.
- **UI đổi hình từng Chủ đề — có, hai chỗ**: (1) floatbar: nút Hình dạng mở `ShapePicker` (`mindmap-studio.tsx:4388-4407`); (2) Ngăn chi tiết nhóm “Kiểu hiện” → Hình dạng (`:4838-4844`, `shapeValue/onPickShape/onRemoveShape`). Cả hai gọi `setTopicShape(map, id, shape|null)` (`mindmap.ts:349`); chọn “Mặc định” (`shapeDefault`) hoặc xoá hình = ghi `null`. `ShapePicker` nhận `value: TopicShape | null` và hiện nhãn mặc định — cơ chế “chưa chọn = null” **đã có sẵn trong UI**, chỉ chưa được nối với preset lúc render.

### 0.3 Export PNG/PDF lấy shape từ đâu

Cả PNG (`export-image.ts:262`) và PDF (`export-pdf.ts:323`) đều vẽ node bằng `topicShapeRadius(size.w, size.h, n.shape)` — tức `n.shape` đã lưu trong `Topic`, giống màn hình, **không** đọc preset. Hệ quả: sửa đúng một nguồn “hình hiệu lực” (xem §1) thì màn hình = PNG = PDF cùng đúng; sửa lệch một đường là preview nói dối, đúng lỗi hiện tại.

### 0.4 Bản đồ mẫu tạo shape thế nào

`buildMapStateFromTemplate` (`src/lib/templates/build.ts:19`) ghi `shape: null` cho **mọi** Chủ đề của mẫu. Áp mẫu (ADR 0046) vì thế luôn ra `rounded` bất kể preset đang chọn — mẫu không tự mang hình. Mẫu của tôi (ADR 0091) thì giữ `shape` đã lưu của từng Chủ đề nguồn.

### 0.5 Ba hướng khả thi và hậu quả

| | (A) Preset ghi đè lúc render cho node “chưa chọn riêng” | (B) Đổi preset = viết lại shape mọi node, một bước Hoàn tác | (C) Preset ghi đè render tất cả, bỏ chọn hình từng node |
|---|---|---|---|
| Cơ chế | Hình hiệu lực = `topic.shape ?? preset.defaultShape`; tạo mới không đóng dấu | Lúc đổi preset, một lần patch toàn bộ `Topic[]` thành `defaultShape` mới | Hình hiệu lực = `preset.defaultShape` luôn |
| Phân biệt “chưa chọn/đã chọn” | Có sẵn: `null` = chưa chọn, không-null = đã chọn (ShapePicker đã dùng đúng ngữ nghĩa này) | Không cần phân biệt — xoá mọi lựa chọn riêng mỗi lần đổi preset | Không cần — xoá hẳn tính năng |
| Undo | Đổi preset không đụng dữ liệu Bản đồ → không tốn bước Hoàn tác, không sửa File bản đồ | Một bước Hoàn tác cho cả lần đổi (đúng API `commit` hiện có), nhưng File bản đồ bị ghi đè hàng loạt | Không đụng dữ liệu |
| File bản đồ / đồng bộ | File giữ nguyên; mở ở máy/preset khác thì hình theo preset của máy đó (nhất quán với màu preset vốn đã là dữ liệu theo máy, ADR 0102/0106) | Hình bị ghi vào file và đi theo file sang máy khác — lẫn lộn hai khái niệm | File giữ nguyên nhưng field `s` thành chết |
| Export PNG/PDF | Dùng cùng hình hiệu lực → khớp màn hình ở mọi preset | Khớp, vì đã ghi vào dữ liệu | Khớp |
| Tính năng chọn hình từng node | Còn nguyên, đúng chỗ đã có (floatbar + Ngăn chi tiết) | Còn, nhưng bị xoá trắng mỗi lần đổi preset mà không báo trước từng node | Bỏ — phá ADR 0034/GLOSSARY “Hình dạng” |
| Điểm yếu | Cần định nghĩa lại “mặc định” theo preset (xem §1) và xử lý node cũ đã bị đóng dấu (§2) | Phá lựa chọn riêng của người dùng một cách im lặng; đổi preset qua lại là mất hình đã chọn | Mất tính năng đang chạy và đã có UI |

## 1. Quyết định: chọn hướng A — `shape` rỗng là “theo preset”

Chốt một hướng duy nhất: **A**.

1. **Hình hiệu lực của một Chủ đề** = `topic.shape` nếu không rỗng (`"rounded" | "rect" | "pill"`), ngược lại là `defaultShape` của Bảng phong cách đang chọn. Công thức này nằm ở **một hàm thuần dùng chung** (cạnh `topicShapeRadius` trong `mindmap.ts`), và màn hình, PNG, PDF, preview picker đều gọi nó — cấm tính lại ở từng renderer.
2. **Tạo Chủ đề mới không đóng dấu hình nữa**: `addTopic` và mọi đường tạo (nút thêm, Enter thêm anh em/con, dán? — xem §3) tạo Chủ đề với `shape: null`. Preset lúc tạo không còn ảnh hưởng gì tới dữ liệu; đổi preset sau đó đổi hình của Chủ đề đó theo — đúng kỳ vọng “đổi chủ đề là đổi hình”.
3. **Người dùng chọn hình riêng** (floatbar hoặc Ngăn chi tiết) = ghi `shape` không-rỗng; chọn “Mặc định”/xoá = ghi `null` về đúng nghĩa “theo preset”. Không thêm field mới, không đổi định dạng File bản đồ (`s` vắng = `null` như cũ), không thêm trục nào cho preset — `defaultShape` chỉ đổi vai trò từ “mặc định lúc tạo” (ADR 0102) thành “hình của node chưa chọn riêng”.
4. **Đổi preset không sửa dữ liệu Bản đồ**: không tốn bước Hoàn tác, File bản đồ không đổi một byte, đồng bộ (ADR 0041) không bị ghi đè hình. Đây cũng là lý do loại B: B biến một thao tác xem (đổi Bảng phong cách theo máy) thành thao tác sửa dữ liệu hàng loạt.
5. Export PNG/PDF trong một phiên dùng đúng preset đang chọn của phiên đó (hình hiệu lực §1.1) — cùng hành vi với màu preset hiện nay. File xuất ra không kèm preset; mở lại file trên máy khác thì shape đã lưu (nếu có) thắng, shape rỗng theo preset của máy đó.

### Hệ quả cho GLOSSARY (ghi để lát implement cập nhật cùng PR code)

- “Hình dạng”: thêm câu — Chủ đề chưa chọn hình riêng (`s` vắng) hiển thị theo `defaultShape` của Bảng phong cách đang chọn; chọn “Mặc định” trong ShapePicker = về trạng thái theo-preset đó.
- “Bảng phong cách”: cụm “Hình dạng mặc định cho Chủ đề tạo mới” đổi thành “Hình dạng cho Chủ đề chưa chọn hình riêng”.

## 2. Node cũ đã bị đóng dấu lúc tạo (di sản của hành vi cũ)

Vấn đề thật: Chủ đề tạo bằng app trước lát sửa này mang `shape` đóng-dấu-bằng-preset-lúc-tạo (thường không rỗng, thường bằng `defaultShape` của preset cũ), nên theo §1 chúng sẽ bị coi là “đã chọn riêng” và không đổi hình khi đổi preset — đúng lỗi người dùng đang phàn nàn, chỉ thu hẹp lại.

Chốt cách xử lý, một cách duy nhất:

- **Chuẩn hoá một lần, tại thời điểm đổi Bảng phong cách đầu tiên sau khi bản sửa này lên**: node có `shape` **bằng đúng** `defaultShape` của preset cũ (preset đang hiệu lực ngay trước lần đổi đó) được coi là đóng-dấu của hệ thống, không phải lựa chọn của người dùng → đặt lại `null` (theo preset mới). Node có `shape` khác `defaultShape` cũ giữ nguyên (coi như người dùng đã chọn riêng). Đây là một commit/Hoàn tác duy nhất cho cả lần đổi, chỉ khi thực sự có node bị đặt lại.
- Đánh đổi được chấp nhận và phải ghi trong ghi chú phát hành: người dùng nào vô tình bấm chọn đúng hình trùng `defaultShape` cũ trong ShapePicker cũng sẽ bị đặt lại `null` ở lần đổi preset đầu tiên đó; hình họ thấy không đổi ở preset cũ, chỉ mất “ghim” khi chuyển preset. Không phân biệt được hai trường hợp này trong dữ liệu hiện có — mọi cách khác (B toàn bộ, không chuẩn hoá) hoặc mất hết lựa chọn riêng hoặc giữ nguyên lỗi.
- Sau lần đổi đầu tiên đó, ngữ nghĩa §1 sạch hoàn toàn: `null` = theo preset, không-rỗng = người dùng chọn. Không chuẩn hoá âm thầm lúc mở file (mở file không được sửa dữ liệu).

## 3. Bản đồ mẫu và các đường tạo khác

- **Mẫu bản đồ (ADR 0046)**: giữ `shape: null` như hiện nay (`templates/build.ts:19`). Nhờ §1, mẫu áp vào sẽ tự mang hình của preset đang chọn — mẫu không tự mang hình mới, và không cần sửa `build.ts`. Đây là hệ quả đúng: mẫu là khung Chủ đề, không phải giao diện.
- **Mẫu của tôi (ADR 0091)**: giữ nguyên `shape` đã lưu của từng Chủ đề nguồn (đã chọn riêng thì thắng preset, chưa chọn thì theo preset) — không đổi.
- **Dán/Sao chép Chủ đề (ADR 0052)**: giữ `shape` của nhánh nguồn nguyên vẹn khi dán (luồng hiện tại giữ mọi field trừ id/parent/vị trí). Node dán vào với `shape: null` sẽ theo preset hiện tại — đúng nghĩa “chưa chọn”.
- **Nhập file/OPML (ADR 0003)**: giữ nguyên — `s` hợp lệ được giữ, lạ bị bỏ (về `null` = theo preset, thay cho “về rounded” như trước; thông báo bỏ shape giữ nguyên).

## 4. `defaultShape` đúng cho từng preset designer (đối chiếu ảnh designer)

Ảnh đối chiếu: ảnh picker 6 ô (Meadow wind, Lantern night, Toy room, Headquarters, Royal twilight, Steamboat ink — gốc “Aa” → 2 nhánh → lá) và ảnh asymmetric 6 ô cùng 6 preset (gốc “Map” → North/Central/South → lá, tập trung vào nét nhánh của ADR 0108; hình hộp ở đây đóng vai trò đối chiếu phụ). Bán kính hiện tại của từng shape: `rounded` = 14px, `rect` = 0, `pill` = `min(w,h)/2` / không-giới-hạn trên màn hình (§0.1).

| Preset | `defaultShape` hiện tại trên `origin/main` | Hình trong ảnh designer | Chốt trong ADR này | Lý do |
|---|---|---|---|---|
| Meadow wind | `rounded` (14px) | Gốc: bầu dục/viên thuôn (tròn hết hai đầu theo chiều ngang, gần `pill`); nhánh + lá: bo góc vừa (~12–14px), lá trắng bo tròn đầu | **Giữ `rounded`** | Không có mức nào trong 3 mức hiện tại vừa cả gốc lẫn lá; `rounded` đúng với đa số node (nhánh/lá chiếm đa số) và gốc sai lệch chấp nhận được. Đổi sang `pill` sẽ làm sai mọi nhánh/lá. Ghi rõ giới hạn này thay vì giả vờ khớp. |
| Lantern night | `rounded` (14px) | Gốc: bo góc ~12px; nhánh và lá: **pill tròn hết** (hai đầu bán nguyệt, rõ ở cả hai ảnh) | **Đổi `rounded` → `pill`** | `rounded` là giá trị lệch design duy nhất trong 6 preset: ảnh picker lẫn asymmetric đều vẽ pill cho nhánh/lá. Gốc bo 12px sẽ thành pill theo preset — chấp nhận (gốc là 1 node, lệch ít hơn lệch toàn bộ nhánh/lá) và ghi rõ. |
| Toy room | `pill` | Gốc, nhánh, lá: pill hết (viền dày, đầu tròn) | **Giữ `pill`** | Khớp đúng. |
| Headquarters | `pill` | Gốc: hình tròn/orb (ADR 0108 có cơ chế gốc riêng); nhánh + lá: pill | **Giữ `pill`** | Khớp đúng cho nhánh/lá; gốc tròn là việc của ADR 0108 §1, không thuộc ADR này. |
| Royal twilight | `rounded` (14px) | Gốc: bo tròn nửa trên kiểu vòm ở ảnh asymmetric, bo góc ở picker; nhánh/lá: bo góc ~12px | **Giữ `rounded`** | Khớp trong giới hạn 3 mức; vòm của gốc là trang trí riêng của ADR 0108, không biểu diễn được bằng enum này. |
| Steamboat ink | `rect` (0px) | Gốc/nhánh/lá: chữ nhật góc cắt nhỏ ~3–5px (nhìn như `rect` có bo rất ít, viền đen dày) | **Giữ `rect`** | Gần đúng nhất trong 3 mức; 4px không có token nên không bịa thêm mức bo theo preset (ADR 0107 giới hạn này giữ nguyên). |

10 preset gốc (ADR 0102) không có ảnh designer mới để đối chiếu trong phiên này: **giữ nguyên `defaultShape` hiện tại** (bright-white/warm-paper/lavender/night/ember = `rounded`, sky-blue/deep-teal = `pill`, forest/graphite/high-contrast = `rect`). Thay đổi duy nhất về giá trị trong đợt này: **`lantern-night.defaultShape: rounded → pill`**.

## 5. Thứ tự lát làm và điều kiện dừng (cho phiên implement sau — phiên này docs-only)

1. **Lát 1 — Hàm hình hiệu lực + nối render/export**: thêm hàm thuần `effectiveShape(topic, preset)` (hoặc tham số `defaultShape`) cạnh `topicShapeRadius`; màn hình (`mindmap-studio.tsx:4056`), PNG (`export-image.ts`) và PDF (`export-pdf.ts`) cùng gọi; ShapePicker hiện “Mặc định” kèm tên preset đang hiệu lực. *Điều kiện dừng:* PNG hay PDF lệch màn hình ở bất kỳ preset nào trong 16 → dừng, sửa hàm chung trước.
2. **Lát 2 — Bỏ đóng dấu lúc tạo**: mọi đường tạo (nút thêm con, Enter anh em/con, outline) tạo `shape: null`; `addTopic` giữ tham số `shape` cho đường dán/nhập nhưng các đường tạo trong app không truyền `defaultShape` nữa. *Điều kiện dừng:* còn đường tạo nào ghi `defaultShape` vào `Topic` (grep `defaultShape` chỉ còn ở preview picker + hàm hình hiệu lực + lát 3) → chưa xong.
3. **Lát 3 — Chuẩn hoá node cũ + sửa `lantern-night`**: đổi `defaultShape` của `lantern-night` thành `pill`; thêm chuẩn hoá §2 tại điểm đổi preset (một commit/Hoàn tác, chỉ khi có node thay đổi), kèm test: node `shape == defaultShape cũ` → `null`, node khác giữ nguyên, node đã `null` không đổi. *Điều kiện dừng:* chuẩn hoá đụng node `shape` khác default cũ, hoặc tạo bước Hoàn tác rỗng khi không có node nào bị đặt lại → sửa trước khi merge.
4. **Lát 4 (chỉ khi ảnh audit sau lát 1–3 đạt) — Mẫu bản đồ**: không có việc code (đã tự đúng nhờ §3); chỉ chụp kiểm tra mẫu áp vào dưới preset `pill`/`rect` hiện hình đúng.

Mỗi lát một PR riêng, merge khi CI `test` xanh, chụp audit desktop/mobile như quy ước ADR 0104 §4. Cập nhật GLOSSARY theo §1 và amend ghi chú trong ADR 0102/0107 bằng một dòng trỏ về ADR này khi lát 1 merge.

## 6. Tiêu chí chấp nhận đo được

1. Tạo Bản đồ mới bằng preset bất kỳ (kể cả `pill`/`rect`), thêm Chủ đề bằng nút/Enter: Chủ đề mới có `shape` rỗng trong dữ liệu, hiển thị đúng hình của preset đó trên màn hình.
2. Đổi Bảng phong cách (ví dụ `rounded → pill → rect`): mọi Chủ đề chưa chọn hình riêng đổi hình theo preset mới ngay trên màn hình, PNG và PDF xuất ra trong cùng phiên khớp màn hình; File bản đồ trên đĩa không đổi vì việc đổi preset (trừ một lần chuẩn hoá §2 nếu có node cũ bị đóng dấu, và lần đó là đúng một bước Hoàn tác).
3. Chọn hình riêng cho một Chủ đề trong floatbar hoặc Ngăn chi tiết, rồi đổi preset: Chủ đề đó giữ hình đã chọn; chọn lại “Mặc định” thì nó theo preset trở lại.
4. Áp Mẫu bản đồ dưới preset `pill`: mọi Chủ đề của mẫu hiện pill; dưới preset `rect`: hiện chữ nhật sắc.
5. `lantern-night` có `defaultShape = pill`; 15 preset còn lại giữ nguyên giá trị hiện tại; không thêm giá trị shape/tocen bo góc mới nào.
6. Mở file cũ (nhập khẩu) có `s` lạ: giá trị bị bỏ + báo như cũ, Chủ đề đó theo preset đang chọn thay vì mặc định `rounded`.
