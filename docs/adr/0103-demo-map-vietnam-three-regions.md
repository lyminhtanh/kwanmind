---
status: proposed
---

# 0103 — Bản đồ mẫu "Việt Nam ba miền": thay bản mẫu Next Token Prediction bằng bản đồ du lịch/văn hoá cho người mới

Phiên PO/thiết kế (docs-only, không sửa code mẫu trong phiên này). Người dùng phản hồi:
bản đồ mẫu hiện tại (`SAMPLE_FILE`/`sampleState` trong `src/lib/sample.ts`, origin/main
tại `5f5f14f` — Chủ đề gốc "Next Token Prediction / Dự đoán token kế tiếp", 4 nhánh:
Tokens, Probabilities, Sampling, Training, có cả `en`+`vi`) quá chuyên môn, không hợp
người mới mở app lần đầu. Yêu cầu: bản đồ mẫu học về vùng miền Việt Nam, có hình ảnh
(nếu được), nhiều màu sắc, khoe được tiếng Việt và tính năng của ứng dụng.

Bản mẫu này **không phải** một Mẫu bản đồ gallery (ADR 0046): nó là bản đồ mẫu mở sẵn
lần đầu trên máy (`sampleLibrary`/`sampleState`, dòng chào ADR 0049 nói "bản đồ mở sẵn
là bản mẫu, sửa tự do"). ADR này chốt nội dung sẽ thay `SAMPLE_FILE` ở một PR code sau;
phiên này chỉ chốt quyết định. Thuật ngữ theo `GLOSSARY.md`: Bản đồ, Chủ đề, Định nghĩa,
Ngăn chi tiết, Nhãn màu, Biểu tượng, Hạn, Đánh dấu xong, Mức chi tiết.

## 1. Cấu trúc cây học (chốt)

Gốc + 3 miền + mỗi miền 2 tỉnh/thành phố + mỗi tỉnh/thành 3 Chủ đề con theo đúng 3 loại
"Địa danh tiêu biểu / Đặc sản / Lễ hội & văn hoá". Tổng 28 Chủ đề: 1 gốc + 3 miền +
6 tỉnh/thành + 18 lá. Nằm trong ngân sách ADR 0046 (≤40 Chủ đề/mẫu) và đọc hiểu trong
1 phút ở Mức chi tiết mặc định (lá ở cấp 3 vẫn hiện tên ngắn; không cấp 4).

### Nội dung dự kiến (ghi ngay trong ADR này, là nội dung sẽ đưa vào `SAMPLE_FILE`)

Cây (tên Chủ đề; Định nghĩa tiếng Việt có dấu đầy đủ ở mọi Chủ đề — xem §4):

- **Việt Nam ba miền** (gốc) — "Ba miền Bắc, Trung, Nam: mỗi miền hai nơi tiêu biểu,
  với địa danh, món ăn và lễ hội đặc trưng."
  - **Miền Bắc** (màu `horn`, Biểu tượng `flag`)
    - **Hà Nội** — "Thủ đô Việt Nam trên ngàn năm lịch sử, bên sông Hồng."
      - Phố cổ và hồ Hoàn Kiếm — "36 phố phường buôn bán sầm uất quanh hồ Hoàn Kiếm
        giữa lòng thủ đô."
      - Phở — "Món nước trứ danh Hà Nội: bánh phở, nước dùng trong, thịt bò hoặc gà."
      - Tết Nguyên đán — "Ngày Tết cổ truyền đầu năm mới, rộn ràng nhất cả nước."
    - **Quảng Ninh** — "Tỉnh miền đông bắc nổi tiếng với vịnh biển và núi Yên Tử."
      - Vịnh Hạ Long — "Vịnh biển với hàng nghìn đảo đá vôi nhấp nhô giữa sóng nước."
      - Chả mực Hạ Long — "Chả mực giã tay dai giòn, đặc sản của vùng biển Hạ Long."
      - Lễ hội Yên Tử — "Lễ hội mùa xuân lên non thiêng Yên Tử, nơi Phật hoàng Trần Nhân Tông."
  - **Miền Trung** (màu `lavender`, Biểu tượng `flag`)
    - **Huế** — "Cố đô xưa bên dòng sông Hương thơ mộng."
      - Cố đô Huế — "Quần thể di tích triều Nguyễn: Đại Nội, lăng tẩm và chùa Thiên Mụ."
      - Bún bò Huế — "Bún nước dùng cay nồng với thịt bò, giò heo và sả ớt."
      - Festival Huế — "Lễ hội văn hoá hai năm một lần với áo dài và nhạc cung đình."
    - **Đà Nẵng** — "Thành phố biển miền Trung năng động bên dòng Hàn Giang."
      - Biển Mỹ Khê và Ngũ Hành Sơn — "Bãi biển cát trắng dài với núi Ngũ Hành Sơn đá vôi."
      - Chả bò Đà Nẵng — "Chả bò dai thơm, dùng kèm bánh tráng cuốn thịt heo nổi tiếng."
      - Lễ hội pháo hoa Đà Nẵng — "Cuộc thi pháo hoa quốc tế trên bầu trời sông Hàn."
  - **Miền Nam** (màu `blush`, Biểu tượng `flag`)
    - **TP. Hồ Chí Minh** — "Thành phố lớn nhất nước, trung tâm kinh tế phương Nam."
      - Chợ Bến Thành và Nhà thờ Đức Bà — "Chợ trung tâm và nhà thờ biểu tượng giữa Sài Gòn."
      - Cơm tấm — "Cơm tấm sườn nướng ăn kèm chả trứng, mỡ hành, nước mắm pha."
      - Đường hoa Nguyễn Huệ — "Đường hoa Tết tại đại lộ đi bộ bên sông Sài Gòn."
    - **Cần Thơ** — "Thủ phủ miền Tây trên dòng Hậu Giang và kênh rạch chằng chịt."
      - Chợ nổi Cái Răng — "Chợ họp trên sông từ tờ mờ sáng với đủ loại trái cây miền Tây."
      - Lẩu mắm — "Nồi lẩu mắm đậm đà ăn cùng cá, tôm và rau đồng quê."
      - Đờn ca tài tử — "Thể loại ca nhạc truyền thống Nam Bộ, được UNESCO ghi danh."

Chọn 2 tỉnh/thành mỗi miền (thay vì liệt kê 63 tỉnh) để lần đầu không quá tải; người
dùng tự thêm tỉnh của mình — đúng tinh thần "bản mẫu sửa tự do" (ADR 0049). Thứ tự
Bắc → Trung → Nam theo chiều dài đất nước.

## 2. Màu sắc (chốt)

Dùng Nhãn màu có sẵn (ADR 0041): trường `col` ngữ nghĩa `mint | blush | lavender |
horn | neutral`, palette nằm trong `src/app/tokens.css` (`--topic-<tên>-{bg,fg,border}`
cho cả light/dark/contrast, mọi cặp fg/bg đạt contrast ≥ 4.5:1 do test chặn). Không
thêm màu mới, không hardcode hex trong nội dung mẫu.

- Gốc: `neutral` (mặc định) — trung tính để 3 miền nổi bật.
- Miền Bắc: `horn` (Vàng ngà — gợi nhắc kinh đô/hoàng thành xưa).
- Miền Trung: `lavender` (Oải hương — gợi nhắc áo dài Huế, hoàng hôn miền Trung).
- Miền Nam: `blush` (Hồng — gợi nhắc hoa trái phương Nam).
- Tỉnh/thành và lá: **không gán màu riêng**, kế thừa trực quan từ nhánh miền qua tên
  nhánh (đúng tinh thần ADR 0041: màu là phân loại do người dùng chọn, không phải mã
  hệ thống; và tránh 28 Chủ đề loè loẹt). Người mới vẫn thấy "mỗi miền một màu" ngay
  ở cái nhìn đầu.

Rủi ro đã biết, chấp nhận có ghi: `horn` nền vàng nhạt gần `neutral` nhất ở theme
light — phân biệt được nhờ viền `--topic-horn-border` đậm hơn hẳn và tên miền viết chữ
(Bắc/Trung/Nam) nên không bao giờ chỉ dựa vào màu (ADR 0041: không chỉ màu đơn độc).
Ba màu miền cố ý tránh `mint` để dành cho việc người dùng tự phân loại sau này.

## 3. Hình ảnh (chốt giới hạn v1; một câu hỏi mở ở §7)

**Không dùng ảnh chụp trong bản mẫu v1.** Lý do kỹ thuật từ chính repo:

- Ảnh trong node (ADR 0038): File bản đồ chỉ giữ ref tương đối `im:{r,h,b,w,ht,m}`;
  blob ảnh sống trong IndexedDB `kwanmind-media` trên từng máy, **không đi trong file
  JSON** và không base64 (giới hạn ADR 0018). Bản mẫu là `SAMPLE_FILE` thuần JSON dựng
  sẵn trong code — nó không mang theo blob nào, nên gán `im` vào mẫu sẽ ra node cụt ảnh
  trên mọi máy mới (đúng hành vi ADR 0038: "thiếu blob thì hiện node không ảnh, không lỗi").
- Hotlink ảnh ngoài (Wikimedia/Unsplash…) bị cấm bởi cùng ADR 0038: phá offline, rò
  tracking, ảnh đổi mất không kiểm soát. Nguồn ảnh hợp lệ duy nhất hiện nay là người
  dùng tự chọn file trên máy mình.

Thay vào đó "hình ảnh" đầu tiên bằng hai cơ chế có sẵn, không phát sinh bản quyền:

1. **Biểu tượng (Biểu tượng, ADR 0010)** — tập đóng 8 icon nét vẽ tay
   `star, flag, lightbulb, question, book, target, heart, people` trong
   `src/lib/topic-icon-paths.ts` (vẽ trong repo, dùng chung canvas/Dàn ý/PNG/PDF):
   miền = `flag`; loại lá theo loại nội dung: Địa danh = `star`, Đặc sản = `heart`,
   Lễ hội & văn hoá = `people`; tỉnh/thành = `target`. Emoji trong text Chủ đề không
   dùng: trường icon là tập đóng, emoji nhét vào chữ làm xấu canvas ở cỡ chữ lớn và
   đọc dài tên Chủ đề (vi phạm trần ngắn của Chủ đề).
2. **Ngăn chi tiết › "Ảnh & liên kết"** vẫn trống ở mẫu (đúng thực tế: người dùng tự
   thêm ảnh chụp quê mình vào đây là tính năng thật, không "diễn" bằng ảnh giả).

Ảnh thật trong mẫu gói sẵn chỉ khả thi khi có cơ chế "seed" blob vào media store lúc
tạo bản mẫu đầu tiên (cần ADR riêng về nguồn ảnh tự sinh/không bản quyền + ngân sách
media) — ghi thành câu hỏi mở §7, không invent ở phiên này.

## 4. Tiếng Việt (chốt)

- Mọi Chủ đề (28/28) có **Định nghĩa tiếng Việt đầy đủ dấu** như nội dung ở §1. Tên
  Chủ đề tiếng Việt thuần (không kèm ngoặc tiếng Anh kiểu bản mẫu cũ "Bộ tách token
  (Tokenizer)").
- `en` chỉ có ở Chủ đề gốc + 3 miền ("Vietnam Through Its Three Regions",
  "The North", "The Central Coast", "The South") và Định nghĩa `en` tương ứng ngắn
  gọn, để người bật EN toggle vẫn thấy khung bản đồ; lá chỉ có `vi` (hiển thị rơi về
  `vi` khi thiếu `en` theo cơ chế ngôn ngữ sẵn có). Lý do: mục tiêu của bản mẫu là
  khoe tiếng Việt — tham lam dịch 18 lá sang EN làm loãng mục tiêu và tốn công soát
  thuật ngữ; EN đầy đủ là việc của một PR dịch sau, không chặn bản mẫu v1.
  `langs: ["vi", "en"]` giữ nguyên như bản mẫu cũ để không động cơ chế chọn ngôn ngữ.

## 5. Khoe tính năng bằng cách nào (chốt — ít, rõ, không rối lần đầu)

| Tính năng | Khoe ở Chủ đề nào | Cách |
|---|---|---|
| Định nghĩa (Ngăn chi tiết) | cả 28 Chủ đề | Định nghĩa §1; bấm một Chủ đề thấy Định nghĩa trước tiên (đúng thứ tự Ngăn chi tiết, GLOSSARY) |
| Nhãn màu theo nhánh | 3 miền | `horn`/`lavender`/`blush` (§2), kèm nút "Áp màu này cho cả Nhánh" là đường người dùng tự khám phá |
| Biểu tượng | miền + 18 lá + 6 tỉnh/thành | map theo loại ở §3 |
| Đánh dấu xong | 2 lá ví dụ | "Phở" và "Vịnh Hạ Long" đặt `done` sẵn như người học đã xem qua (cho thấy dấu xong là gì mà không cần app tự làm gì) |
| Hạn | 3 lá ví dụ | xem lưu ý ngày tháng bên dưới |

**Lưu ý bắt buộc về Hạn:** ngày Hạn là ngày tháng tuyệt đối trong File bản đồ, nên
ghi cứng `2026-…` vào `SAMPLE_FILE` sẽ thành ngày quá khứ/đã hết hạn — sai nghĩa.
PR code thay mẫu phải **tính ngày tương đối lúc tạo bản mẫu lần đầu** (ví dụ: "Lễ hội
pháo hoa Đà Nẵng" = hôm nay + 14 ngày, "Đường hoa Nguyễn Huệ" = + 7, "Festival Huế" =
+ 21) rồi mới lưu vào Bản đồ của người dùng; không ghi ngày cứng trong hằng mẫu.
Chủ đề thường có Hạn hiện mốc trung tính (ADR 0096), đúng quảng cáo "đặt Hạn cho việc
học" (ví dụ để nhắc đọc phần lễ hội trước chuyến đi) mà không giả vờ đây là Việc.

Không khoe ở lần đầu: Ảnh trong node (§3), File đính kèm, Liên kết ngoài/chéo, nhắc hạn
theo gói (gói lazy bật trong Ngăn chi tiết khi cần, ADR 0062), và không thêm Chủ đề
hướng dẫn ẩn trong cây mẫu — dòng chào ADR 0049 đã đảm nhiệm vai trò chỉ đường mở đầu.

## 6. Độ khó (chốt)

Người mới chưa biết gì cũng hiểu trong 1 phút: đọc trái→phải thấy Việt Nam, ba miền ba
màu, mỗi miền hai nơi quen thuộc (Hà Nội/Huế/TP.HCM ai cũng biết), bấm bất kỳ lá nào
thấy một câu Định nghĩa đời thường. Không thuật ngữ chuyên môn, không tiếng Anh trong
lá, không nhánh quá 3 Chủ đề con ở bất kỳ nút nào. Đây là bản đồ *để sửa tiếp* (thêm
tỉnh quê mình, gắn ảnh thật), không phải bài giảng phải đọc hết.

## 7. Câu hỏi mở (không invent số liệu; PO/người-review chốt sau)

1. Ảnh trong mẫu gói sẵn: có làm cơ chế seed blob (ảnh tự sinh vẽ bằng SVG trong repo,
   hoặc ảnh cấp phép rõ ràng đóng gói kèm repo) trong một ADR riêng sau v1 không?
   Nếu có, ngân sách media và cách seed trên máy đã có bản mẫu cũ ra sao?
2. EN đầy đủ cho 18 lá: làm ngay trong PR thay mẫu hay để PR riêng sau khi PO duyệt
   bản dịch mẫu ở §4 (EN của gốc + 3 miền)?
3. Hạn tương đối (§5): mốc +7/+14/+21 ngày cố định, hay neo theo mùa lễ hội thật của
   năm hiện tại? (Neo mùa thật cần dữ liệu ngày lễ hội từng năm — rủi ro sai sự thật
   nếu không cập nhật hằng năm.)
4. `done` sẵn ở 2 lá (§5): giữ nguyên cả hai, hay chỉ một để bản mẫu trông "chưa học"
   hơn với người mới hoàn toàn?

## 8. Bổ sung (chốt ở phiên PO hình ảnh v2): giữ không ảnh chụp trong bản mẫu v2

Phiên PO này (docs-only) chốt câu hỏi mở §7.1 cho phạm vi **v2**; đối chiếu code
hiện tại trên `origin/main` (`src/lib/sample.ts`, `src/lib/node-media.ts`,
`src/lib/node-image.ts`, `src/lib/export-image.ts`, `src/lib/export-pdf.ts`).

### 8.1 Bằng chứng kỹ thuật (đã kiểm chứng trong code)

- **Ảnh trong node không đi trong File bản đồ.** `SAMPLE_FILE` là JSON thuần; trường
  `im:{r,h,b,w,ht,m}` chỉ là ref tương đối, blob sống trong IndexedDB
  `kwanmind-media` của từng máy (ADR 0038). Gán `im` vào mẫu mà không có cơ chế seed
  sẽ ra "node không ảnh" trên mọi máy mới — đúng hành vi hiện tại, nhưng là ảnh
  hỏng trá hình ở lần mở đầu.
- **Định dạng ảnh node bị khoá cứng:** `sanitizeNodeImage` (`node-media.ts`) chỉ
  chấp nhận `image/jpeg` | `image/webp`, mỗi ảnh ≤ 2 MB (`NODE_IMAGE_MAX_BYTES`),
  cạnh dài ≤ 1600px (`NODE_IMAGE_MAX_EDGE`), ref là tên file trần. SVG vẽ trong
  repo và PNG đều **không lọt** vào đường ảnh node hiện tại; muốn dùng phải có bước
  raster hoá sang JPEG/WebP ở thời điểm seed (một cơ chế mới, không tồn tại).
- **Ngân sách media toàn bản đồ** là 50 MB (`MEDIA_BUDGET_BYTES`, `node-image.ts`)
  cho ảnh + đính kèm cộng lại — ảnh mẫu seeded sẽ ăn vào ngân sách của người dùng
  thật nếu không đặt trần riêng.
- **Export đã sẵn sàng:** PNG (`export-image.ts`, `nodeImages` data URL) và PDF
  (`export-pdf.ts`, pdf-lib `drawImage`) đều nhúng ảnh node khi có. Tức là nếu một
  ngày có seed thật, ảnh sẽ xuất hiện trên PNG/PDF mà không cần sửa export — và
  ngược lại, hiện tại không có ảnh nào đểexport, đúng thiết kế v1.

### 8.2 Quyết định cho v2 (chốt)

1. **Giữ nguyên §3: bản mẫu v2 không có ảnh chụp, không có ảnh tự sinh.** "Hình
   ảnh" của v2 = Biểu tượng (`flag/star/heart/people/target`, tập đóng ADR 0010) +
   Nhãn màu 3 miền (§2), dùng chung cho canvas/Dàn ý/PNG/PDF như hiện tại. Node
   nào cũng **không** gắn ảnh — kể cả các địa danh chính. Ngăn chi tiết ›
   "Ảnh & liên kết" để trống đúng sự thật (§3).
2. **Không tải ảnh từ mạng** cho bản mẫu ở bất kỳ phiên nào chưa chốt nguồn: chưa
   có nguồn nào trong tầm soát được (tên tác giả/giấy phép từng ảnh, tính ổn định
   của file, offline) để đưa vào một hằng số trong repo. Hotlink bị cấm (§3).
3. **Lý do giữ không ảnh ở v2** (không phải "chưa có thời gian vẽ"):
   (a) đường ảnh node không nhận SVG/PNG nên ảnh tự sinh trong repo vẫn cần một
   cơ chế seed blob JPEG/WebP mới (đếm hash, ghi IndexedDB, xử lý máy đã có bản
   mẫu cũ, SSR bỏ qua) — đó là một ADR + PR code riêng, không phải việc của bản
   mẫu; (b) seed chạy đúng lúc mở app lần đầu, mọi chậm trễ/giật ở đó đều tính
   vào ấn tượng đầu — trong khi giá trị chính của bản mẫu (§6) là mở ngay và
   hiểu trong 1 phút; (c) nguồn ảnh hợp lệ duy nhất hiện nay, tự vẽ trong repo,
   chưa tồn tại dưới dạng asset (chỉ có icon nét đóng, không có minh hoạ địa
   danh). Chốt v2 không ảnh là chốt "không giả vờ", không phải chốt "không bao
   giờ".

### 8.3 Điều kiện xét lại (đóng §7.1 thành backlog có điều kiện)

Chỉ mở lại khi đủ cả bốn điều kiện, trong một ADR riêng về seed media:

1. Có cơ chế seed blob lúc tạo bản mẫu lần đầu (ghi `im` + blob JPEG/WebP đã
   raster hoá vào `kwanmind-media`, idempotent trên máy đã có bản mẫu cũ, bỏ qua
   an toàn ở SSR), kèm test neo cây mẫu như §Consequences.
2. Nguồn ảnh đóng gói trong repo, tự vẽ hoặc giấy phép rõ từng file, chạy offline
   hoàn toàn; **không** hotlink, không tải lúc chạy.
3. Trần dung lượng riêng cho mẫu: **≤ 6 ảnh, mỗi ảnh ≤ 150 KB sau raster, tổng
   ≤ 1 MB** (nằm trong ngân sách 50 MB sẵn có, không cạnh tranh với ảnh người
   dùng tự thêm). Nếu vượt trần này thì cắt số lượng node, không tăng trần.
4. Danh sách node ứng viên nếu xét lại (địa danh chính trước, đặc sản/lễ hội
   sau): Vịnh Hạ Long, Phố cổ và hồ Hoàn Kiếm, Cố đô Huế, Biển Mỹ Khê và Ngũ
   Hành Sơn, Chợ Bến Thành và Nhà thờ Đức Bà, Chợ nổi Cái Răng. Ảnh (khi có)
   mặc nhiên xuất hiện trên PNG/PDF export theo §8.1, không cần cờ riêng.

§7.1 đóng ở mức trên; §7.2–§7.4 không đổi.

## Consequences

- Việc thay `SAMPLE_FILE` (và các test đang neo vào cây "Next Token Prediction" như
  `branch-hull.test.mjs`, `export-image.test.mjs` dùng `sampleState()`) là PR code
  riêng sau ADR này; PR đó phải cập nhật test neo theo cây mới và tính Hạn tương đối
  lúc seed (§5), không sửa ở phiên PO này.
- ADR 0049 (dòng chào) tham chiếu "bản mẫu" chung chung, không neo tên "Next Token
  Prediction" — không cần sửa.
- Mẫu gallery (ADR 0046) không đổi; bản mẫu mở sẵn lần đầu và Mẫu khởi đầu là hai thứ
  khác nhau theo GLOSSARY, ADR này chỉ đụng thứ nhất.
