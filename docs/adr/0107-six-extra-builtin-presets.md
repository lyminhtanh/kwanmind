# ADR 0107: Mở rộng preset dựng sẵn từ 10 lên 16 (thêm 6 preset designer)

Status: Accepted (sửa ADR 0102 về quyết định đếm preset)

## Quyết định

Đợt này mở rộng danh sách preset dựng sẵn trong `src/lib/builtin-stylesheets.ts` từ 10 lên **16 preset** bằng cách **thêm** 6 preset designer mới (`meadow-wind`, `lantern-night`, `toy-room`, `headquarters`, `royal-twilight`, `steamboat-ink`); 10 preset gốc giữ nguyên không đổi. Đây là quyết định chủ đích của đợt mở rộng này.

Mọi bất biến còn lại của ADR 0102 giữ nguyên: preset khoá cứng 5 trục; không custom editor; Theme × Stylesheet độc lập (ADR 0106); hạ dữ liệu cũ xuống preset gần nhất theo nền; cổng tương phản chữ ≥ 7:1 trên nền và trên Chủ đề mọi cấp, đường ≥ 3:1; preview vẽ từ dữ liệu preset.

## Mapping designer → field thật của code

`CanvasStyleColors` chỉ có `bg/nodeBg/nodeText/line/root/progress/hullLine/hullFill`; `BranchColor` chỉ có `{bg, text}`; `TopicShape` chỉ có `rounded|rect|pill`.

- Canvas bg → `bg`; node con bg/text → `nodeBg`/`nodeText`; đường nối → `line` (+`progress`); nhánh → `branchColors[].bg` với text trắng (xem mục cổng dưới).
- Màu nền/viền gốc của designer → `root` (trường `root` của code là màu **viền/đường của Chủ đề gốc**, không phải nền gốc — như mọi preset cũ). Chữ gốc, chữ phụ (sub) và màu chọn (selected) **không có field** trong dữ liệu preset: chữ dùng `nodeText`, màu chọn không lưu được theo preset. Đây là giới hạn dữ liệu hiện tại, không thêm field trong đợt này.
- Bo góc: 12px/10px → `rounded`, 16px/14px → `pill`, 4px → `rect`. Code không nhận bán kính theo preset nên độ bo góc đúng từng px không biểu diễn được bằng enum hiện tại; không thêm hex/token nào ngoài dữ liệu preset.
- Pattern mây (Toy room), glow (Headquarters), bóng cứng/viền đôi khi chọn (Steamboat) không có cơ chế trong code theo preset → bỏ qua, ghi rõ ở đây.
- Tông: +3 sáng (Meadow wind, Toy room, Steamboat ink), +3 tối (Lantern night, Headquarters, Royal twilight) → tổng 8 sáng + 8 tối. Mode theo enum thật: Meadow/Lantern/Toy/Headquarters = `outline`, Steamboat = `fill`, Royal twilight = `lines` (xem mục đối chiếu ảnh bên dưới).

## Cổng tương phản: các hex đã phải chỉnh tối thiểu

Màu chính (bg/nodeBg/nodeText/line/root) của designer đều qua cổng trừ đường Meadow `#9DB394` (2.03:1 trên nền → tối lại `#809279`, ≥3:1). Màu nhánh đi kèm chữ tối không thể qua cổng ở cấp 4 (`shadeByLevel` tối hoá ×0.46; đen tuyệt đối trên nền cấp 4 của trắng cũng chỉ 4.56:1), nên nhánh dùng chữ trắng và nền nhánh tối lại theo một hệ số RGB đồng nhất — mức tối thiểu để trắng đạt ≥7:1 ở cấp 1 (các cấp sâu hơn tối hơn nên đều qua). Bảng đầy đủ hex trước/sau nằm trong thân PR mở đợt này.


## Đối chiếu ảnh preview của designer (bổ sung sau khi mở PR)

Ảnh 6 ô của designer cho thấy nhánh cấp 1 là **nền nhạt/tint + viền màu đậm** (Meadow, Lantern, Toy, Headquarters, Royal) và nhánh đặc một màu (Steamboat: đỏ/vàng đặc, viền đen). Các cặp hex trong brief vì thế đọc là màu nhấn/tint, không phải nền đặc. Theo đó Meadow wind, Lantern night, Toy room và Headquarters chuyển từ `fill` sang `outline` (màu nhánh làm viền trên nền `nodeBg`, đúng enum sẵn có); Royal twilight giữ `lines`; Steamboat ink giữ `fill`. Bảng hex không đổi.

Giới hạn còn lại so với ảnh, do dữ liệu hiện tại không biểu diễn được: (1) tint riêng từng nhánh — mọi nhánh dùng chung một `nodeBg` (đối với preset sáng là trắng và preset tối là nền đậm của preset, gần tint về độ sáng chứ không đúng hue từng nhánh); (2) Chủ đề gốc đặc màu có chữ tương phản (ảnh: gốc xanh lá/đỏ/vàng/đen đặc) — trong code gốc dùng `nodeBg` + chữ `nodeText` + viền `root`, như mọi preset cũ. Ảnh demo không đính vào repo.

## Hệ quả

Picker tự liệt kê từ `BUILTIN_STYLESHEETS` nên 16 preset hiện diện + preview như các preset khác, không sửa UI. Test đếm/tên cập nhật lên 16 preset, 8+8. ADR 0102 giữ nguyên trừ số lượng preset.
