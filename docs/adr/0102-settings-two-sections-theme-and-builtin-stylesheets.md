# ADR 0102: Cài đặt giao diện chỉ còn 2 mục — Theme và Stylesheet dựng sẵn

Status: Proposed (PO/thiết kế — phiên này không sửa product code)

Phản ánh của người dùng: việc cài đặt giao diện hiện tại quá phức tạp. Yêu cầu chốt: gom lại chỉ dùng **stylesheet**, gồm 10 stylesheet dựng sẵn (built-in) gồm sẵn cả sáng/tối, màu sắc, hình dạng Chủ đề, style và kiểu Bản đồ; cuối cùng màn hình cài đặt giao diện chỉ còn **2 section: Theme (Light / Dark / System) và Stylesheet (10 lựa chọn dựng sẵn)**. Không còn custom.

## Hiện trạng đã kiểm chứng trên `origin/main` (afe4634) lúc viết ADR

Màn hình đang chứa, trong popover ⋯ → Hiển thị ở `src/components/mindmap-studio.tsx` (khoảng dòng 3772–3960), lần lượt:

| # | Mục hiện tại | Ở đâu / dữ liệu |
|---|---|---|
| 1 | Gam màu (Theme): Tự động / Sáng / Tối / Tương phản (4 lựa chọn) | `mindmap-studio.tsx` popover Hiển thị; menu nhanh ở header (dòng ~3681–3710, ADR 0086) lặp lại đúng 4 lựa chọn này. Lưu `kwanmind.theme` (`src/lib/theme.ts`, `ThemeMode = auto|light|dark|contrast`), áp qua `data-theme` + tokens ở `src/app/tokens.css`. |
| 2 | Phong cách canvas (Canvas style): 4 lựa chọn dựng sẵn Mono / Sky / Warm / Night | Cùng popover; hằng `BUILTIN_STAGE_STYLES` trong `src/lib/canvas-styles.ts`; màu ở `tokens.css` (`.km-stage[data-s=…]`). |
| 3 | Bộ sưu tập phong cách (Style gallery): 12 palette dựng sẵn | Cùng popover (`STYLE_GALLERY`, `src/lib/style-gallery.ts`, ADR 0039). Sửa một gallery → đi đường custom. |
| 4 | Bảng phong cách (Style sheets): 4 sheet dựng sẵn (Đậm theo nhánh / Viền đêm / Chỉ đường màu / Thép đá) + nút **Sửa** từng sheet | Cùng popover (`STYLE_SHEETS`, `src/lib/style-sheet.ts`, ADR 0069); nút Sửa mở custom editor khởi tạo từ sheet. |
| 5 | Phong cách của tôi (custom styles): danh sách style tự tạo (tối đa 20) + nút Sửa từng style + nút **Tạo mới** | Cùng popover; `canvasStylesState.styles` trong `src/lib/canvas-styles.ts` (`MAX_CUSTOM_STYLES = 20`). |
| 6 | Trình sửa style tuỳ chỉnh (modal): sửa tên + 6–8 màu hex, lưu/xoá | `mindmap-studio.tsx` khoảng dòng 5140–5290; logic ở `src/components/studio/useCanvasStyles.ts` (`openStyleEditorCreate/Edit/FromSheet`, `saveStyleEditor`, `deleteStyleFromEditor`). |
| 7 | Bố cục (Layout): Tự động / Từ trên xuống / Cân bằng / Toả tròn / Tự do (5 lựa chọn, theo Bản đồ) | Cùng popover Hiển thị, ngay dưới khối style. |
| 8 | Ngôn ngữ giao diện: Tiếng Việt / English | Cùng popover. |
| 9 | Chế độ dễ đọc (Easy Read): bật/tắt | Cùng popover (và item ở menu ⋯ khi màn hình hẹp). |
| 10 | Telemetri: gửi báo lỗi bật/tắt | Cùng popover. |
| 11 | Đường biên nhánh (Branch hull): bật/tắt | Cùng popover. |
| 12 | Cỡ chữ: A− / % / A+ | Cùng popover. |

Ba lớp dữ liệu cùng nằm trong một kho `kwanmind.canvasStyles.v1` (`selected` là một chuỗi duy nhất dạng `mono|sky|warm|night`, `gallery:<id>`, `sheet:<id>`, `custom:<id>` — xem `parseCanvasStyles`/`selectCanvasStyle` trong `src/lib/canvas-styles.ts`). Tức là người dùng thực tế phải hiểu ba khái niệm chồng nhau (stage style, gallery, sheet) cộng custom editor, trong khi cả ba đều chỉ là "bảng màu của canvas".

**Mẫu bản đồ (templates) là khái niệm khác, không thuộc ADR này**: Mẫu bản đồ dựng sẵn (ADR 0046, ở Thư viện) và Mẫu của tôi (ADR 0091, `kwanmind.userTemplates.v1`) là khung Chủ đề để tạo Bản đồ mới, không phải giao diện. ADR này không đụng tới chúng.

## Quyết định

### 1. Hai section duy nhất cho giao diện: Theme và Stylesheet

Màn hình/popover cài đặt **giao diện** chỉ còn đúng 2 section:

- **Theme (Gam màu giao diện)**: 3 lựa chọn — `Sáng (Light)`, `Tối (Dark)`, `Hệ thống (System)`. `System` = theo `prefers-color-scheme` của máy, cập nhật sống khi máy đổi (giữ cơ chế `watchSystemTheme` hiện có). Không còn lựa chọn thứ tư (xem Câu hỏi mở Q1 về chế độ Tương phản hiện tại).
- **Stylesheet (Bảng phong cách)**: đúng 10 preset dựng sẵn, chọn 1, áp dụng ngay, xem trước bằng Bản đồ thu nhỏ như sheet picker hiện tại (ADR 0069). Không có nút tạo/sửa/xoá nào trong section này (mục 2).

Mỗi preset định nghĩa đủ 5 trục sau, và **khoá cứng cả 5 trục** (người dùng không chỉnh từng trục lẻ):

| Trục | Ý nghĩa |
|---|---|
| Sáng/Tối của canvas | Nền canvas và Chủ đề thuộc họ sáng hay tối (xem mô hình mục 4) |
| Bảng màu | Họ màu chủ đạo (trung tính, lạnh, ấm, nhánh nhiều màu…) |
| Hình Chủ đề mặc định | Bo góc / Chữ nhật / Viên nang — chỉ là **mặc định cho Chủ đề tạo mới**; không ghi đè Hình dạng đã lưu trên từng Chủ đề trong File bản đồ (GLOSSARY "Hình dạng", ADR 0034-topic-shape) |
| Style đường/viền | Cách tô Chủ đề: tô nền đơn / tô theo nhánh / chỉ viền / chỉ đường màu / một màu đường duy nhất |
| Kiểu Bản đồ (map style) | Màu theo Nhánh cấp 1 trải đều, hay một màu xuyên suốt; chủ đề gốc lấy màu nào |

10 preset (tên tiếng Việt trước, tiếng Anh sau — tên VI là tên hiển thị mặc định):

| # | Tên | Sáng/Tối canvas | Bảng màu | Hình mặc định | Style đường/viền | Kiểu Bản đồ |
|---|---|---|---|---|---|---|
| 1 | Trắng sáng / Bright white | Sáng | Trung tính trắng | Bo góc | Nền đơn, đường đơn | Một màu xuyên suốt |
| 2 | Giấy ấm / Warm paper | Sáng | Ấm kem | Bo góc | Nền đơn, đường đơn | Một màu xuyên suốt |
| 3 | Bầu trời / Sky blue | Sáng | Xanh lạnh | Viên nang | Nền đơn, đường đơn | Một màu xuyên suốt |
| 4 | Rừng / Forest | Sáng | Xanh lá | Chữ nhật | Tô theo nhánh | Màu theo Nhánh |
| 5 | Oải hương / Lavender | Sáng | Tím nhạt | Bo góc | Chỉ đường màu theo nhánh | Màu theo Nhánh (đường) |
| 6 | Đêm / Night | Tối | Xanh xám tối | Bo góc | Nền đơn, đường đơn | Một màu xuyên suốt |
| 7 | Than chì / Graphite | Tối | Xám tối | Chữ nhật | Chỉ viền theo nhánh | Màu theo Nhánh (viền) |
| 8 | Ngọc đậm / Deep teal | Tối | Xanh ngọc tối | Viên nang | Nền đơn, đường đơn | Một màu xuyên suốt |
| 9 | Than lửa / Ember | Tối | Nâu cam tối | Bo góc | Chỉ đường màu theo nhánh | Màu theo Nhánh (đường) |
| 10 | Tương phản cao / High contrast | Tối | Đen/trắng | Chữ nhật | Chỉ viền, một màu đường | Một màu xuyên suốt, hợp in trắng-đen |

Cả 10 preset đều phải qua cổng tương phản hiện hành (chữ trên nền ≥ 7:1, đường phi chữ ≥ 3:1 — ADR 0042/0069) trong test CI như các gallery/sheet hiện tại; preset nào không qua cổng thì chưa được ship. Màu dữ liệu của preset là dữ liệu tĩnh trong repo như ADR 0039/0069 (không phải lazy package, ADR 0027 không đổi).

### 2. Bỏ hẳn custom editor

Bị bỏ, không có đường thay thế:

- Modal sửa style tuỳ chỉnh (sửa tên, nhập 6–8 ô màu hex, Lưu/Xoá) và toàn bộ đường `openStyleEditorCreate/Edit/FromSheet` trong `useCanvasStyles.ts`.
- Nút **Tạo mới** phong cách, nút **Sửa** trên từng gallery/sheet/custom style.
- Khái niệm "20 ô custom style" (`MAX_CUSTOM_STYLES`), `createCustomStyle/updateCustomStyle/deleteCustomStyle/uniqueStyleName` và việc sửa một preset dựng sẵn thành style cá nhân (ADR 0039, 0069).
- Gallery tự tạo: không còn cách tạo/phát triển kho style cá nhân; 3 lớp stage/gallery/sheet hợp nhất thành đúng 1 danh sách 10 preset.

Hệ quả lên ADR cũ: ADR 0033 (custom style là runtime data) bị thay thế ở phần custom; ADR 0039 (gallery) và ADR 0069 (sheets) bị thay thế bởi danh sách 10 preset hợp nhất này. Các bất biến còn sống: preview = PNG = PDF qua cùng một phép gán màu, cổng tương phản 7:1/3:1, stylesheet là dữ liệu theo thiết bị không vào File bản đồ.

### 3. Dữ liệu cũ của người dùng: hạ xuống preset gần nhất, báo một lần

Chốt một cách duy nhất: **giảm xuống preset gần nhất theo màu nền canvas, báo cho người dùng một lần, rồi xoá dữ liệu custom**. Cụ thể:

- Khi lần đầu mở bản mới: nếu `selected` đang là `custom:<id>` hoặc `gallery:<id>` không thuộc 10 preset, hệ thống chọn preset có (a) cùng họ sáng/tối theo độ sáng nền `bg`, rồi (b) gần nhất về màu nền trong họ đó; ghi preset đó thành lựa chọn hiện tại.
- Hiện **một thông báo duy nhất, một lần** (không lặp lại sau khi đã thấy): nêu tên style cũ của họ (nếu là custom), preset mới được áp, và câu "Từ nay chỉ còn 10 phong cách dựng sẵn; style tự tạo không còn sửa được nữa."
- Sau khi đã báo và áp preset, xoá các custom style khỏi `kwanmind.canvasStyles.v1`; các lựa chọn `gallery:`/`sheet:` cũ cũng được ánh xạ tương tự (gallery/sheet cũ không còn trong danh sách 10 thì hạ xuống preset gần nhất, báo cùng một thông báo).
- Bản đồ của người dùng **không bị sửa**: stylesheet chưa bao giờ vào File bản đồ (ADR 0033/0069), nên file, Chủ đề, Nhãn màu, Hình dạng từng Chủ đề giữ nguyên nguyên trạng. Không có chế độ chỉ-đọc-xem-lại style cũ — giữ lại một kho style chết chỉ để xem sẽ tái tạo đúng sự phức tạp ADR này loại bỏ.
- Ung dung khoảng cách "gần nhất" để phiên implement chốt trong spec kèm test — xem Câu hỏi mở Q2.

### 4. Theme và Stylesheet không tranh nhau: hai phạm vi độc lập, preset khoá sáng/tối của riêng canvas

Mô hình duy nhất: **Theme điều khiển lớp vỏ ứng dụng (chrome) — popover, panel, header, danh sách; Stylesheet điều khiển riêng canvas — nền canvas, Chủ đề, đường nối.** Mỗi preset tự mang họ sáng/tối cho canvas (5 preset sáng, 5 preset tối), và họ đó **khoá cứng trong preset**: chọn Theme = Tối không làm tối một preset sáng, và ngược lại chọn preset tối không làm tối lớp vỏ app.

Lý do chọn mô hình này: yêu cầu gốc nói "10 stylesheets built-in gồm sẵn light/dark" — tức sáng/tối nằm trong preset; đồng thời vẫn là 3 lựa chọn Theme độc lập. Nếu Theme ghi đè preset thì 10 preset thực chất chỉ còn 5 (bị ép sáng/tối hai lần), và preset Tương phản cao/Thép đá mất ý nghĩa in ấn. Hệ quả chấp nhận được: lớp vỏ tối + canvas sáng (hoặc ngược lại) là trạng thái hợp lệ; preview thu nhỏ trong section Stylesheet phải vẽ đúng canvas của preset để người dùng không bất ngờ. Menu nhanh Gam màu ở header (ADR 0086) nếu còn giữ thì chỉ đổi Theme, không đổi Stylesheet — xem Câu hỏi mở Q3.

### 5. Các cài đặt ngoài giao diện đi đâu

Hai section chỉ áp cho **mục giao diện**. Các cài đặt còn lại giữ nguyên vị trí và hành vi hiện tại, không bị gom:

- Bố cục Bản đồ (5 lựa chọn, theo Bản đồ), Ngôn ngữ giao diện, Chế độ dễ đọc, Cỡ chữ, Đường biên nhánh, Telemetri: giữ trong popover Hiển thị như các section riêng hiện có (hiện trạng mục 7–12 ở bảng trên). ADR này không đổi chúng; chỉ khối Theme + 3 lớp style + custom editor bị thay bằng 2 section.
- Mẫu bản đồ / Mẫu của tôi (ADR 0046/0091): giữ ở Thư viện, không phải cài đặt giao diện.
- Hình dạng / Nhãn màu / Biểu tượng của từng Chủ đề: giữ nguyên là thuộc tính của Chủ đề trong File bản đồ (chọn trong Ngăn chi tiết / floatbar như hiện tại); preset chỉ đặt Hình mặc định cho Chủ đề mới (mục 1), không thay thế các thuộc tính từng Chủ đề này.

### 6. Tiêu chí chấp nhận đo được

1. Mở popover Hiển thị: khối giao diện có đúng 2 section có nhãn — Theme với đúng 3 nút (Sáng/Tối/Hệ thống) và Stylesheet với đúng 10 preset dựng sẵn, mỗi preset có preview thu nhỏ vẽ từ chính dữ liệu của nó.
2. Quét toàn UI (kể cả khi màn hình hẹp và menu header): không còn nút/chữ nào gồm "Tạo mới" phong cách, "Sửa" phong cách, "Phong cách của tôi", ô nhập màu hex cho style, hay bất kỳ lối vào custom editor nào.
3. Đổi Theme không đổi màu canvas; đổi Stylesheet không đổi màu lớp vỏ app; `System` đổi theo máy đang chạy mà không cần tải lại trang.
4. Người dùng đang dùng custom/gallery/sheet cũ: lần mở đầu được báo đúng một lần (có tên cũ + preset mới), sau đó lựa chọn cũ không còn xuất hiện; dữ liệu custom đã bị xoá khỏi `kwanmind.canvasStyles.v1`; File bản đồ không đổi một byte nào vì việc này.
5. Cả 10 preset qua cổng tương phản trong CI (chữ ≥ 7:1 trên nền và trên Chủ đề; đường ≥ 3:1 trên nền canvas) và preview = PNG = PDF như ADR 0069; test cũ cho gallery/sheet/custom được thay bằng test cho 10 preset (không giữ test cho tính năng đã bỏ).
6. Chọn preset có Hình mặc định là Viên nang/Chữ nhật: Chủ đề tạo mới mang hình đó; Chủ đề đã có giữ nguyên Hình dạng đã lưu.

## Câu hỏi mở (chưa chốt — không invent trong phiên implement nếu chưa có quyết định)

- **Q1 — Chế độ "Tương phản" (contrast) hiện tại đi đâu?** Theme mới chỉ có Sáng/Tối/Hệ thống theo yêu cầu; preset 10 (Tương phản cao) mang tương phản cho canvas, nhưng lớp vỏ app mất chế độ contrast riêng. Cần chốt: bỏ hẳn, hay giữ contrast như một tuỳ chọn Theme thứ tư ngoại lệ? Chưa có quyết định; mặc định theo ADR này là bỏ khỏi Theme và bù bằng preset 10 cho canvas.
- **Q2 — Công thức "preset gần nhất" (mục 3)**: dùng khoảng cách Euclidean trên RGB của màu nền, hay trên Lab? Ngưỡng nào thì hạ thẳng xuống preset mặc định thay vì tính? Cần chốt kèm ví dụ kiểm chứng trong spec của phiên implement.
- **Q3 — Menu nhanh ở header (ADR 0086)**: giữ (chỉ đổi Theme, 3 lựa chọn), hay bỏ hẳn để chỉ còn một lối vào Theme trong popover Hiển thị? ADR này không chốt; cả hai đều tương thích với mô hình mục 4.
- **Q4 — Tên 10 preset**: bảng mục 1 là đề xuất PO trong phiên này; cần duyệt lần cuối trước khi implement (đặc biệt #5, #7, #9 là họ màu tái dùng từ gallery/sheet hiện có). Đổi tên không đổi id preset.
- **Q5 — Hình mặc định của preset có áp cho Chủ đề nhập từ File bản đồ/OPML không?** ADR này chỉ nói Chủ đề tạo mới; trường hợp nhập dữ liệu cũ thiếu Hình dạng chưa chốt.

## Hệ quả

Người dùng cuối mất khả năng tự tạo/sửa phong cách — đánh đổi có chủ đích lấy một màn hình cài đặt giao diện đọc hiểu trong một lần nhìn (đúng phàn nàn gốc). Code bỏ được modal editor, 3 lớp style và kho custom; đổi lại phiên implement phải viết migration một lần (mục 3) và test cho 10 preset. Ba ADR 0033/0039/0069 bị thay thế phần liên quan như mục 2 ghi; các ADR khác (0042 tương phản, 0046/0091 mẫu, 0086 menu header) giữ nguyên trừ điểm Q3 chưa chốt.
