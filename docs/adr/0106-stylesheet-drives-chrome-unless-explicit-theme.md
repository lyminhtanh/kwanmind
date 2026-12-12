# ADR 0106: Preset điều khiển sáng/tối của cả app trừ khi người dùng đã chốt Theme tường minh — sửa ADR 0102 mục 4

Status: Proposed (PO — phiên này không sửa product code; implementer làm theo mục 3)

Phản ánh của người dùng (điện thoại, 2026-12-12): người dùng chọn preset tối **Ngọc đậm**, nhìn thấy canvas tối nhưng lớp vỏ app (popover Hiển thị, header) vẫn sáng; nút **Sáng** trong Gam màu đang được chọn, còn nhãn Tự động báo "theo máy — đang Tối". Kỳ vọng của người dùng: chọn preset tối/sáng thì **toàn app** đi theo phía đó. Phiên trước (PR #409) đã từ chối tự-khớp với lý do trích ADR 0102 mục 4/§6.3 — ADR này xét lại chính quyết định đó.

## Hiện trạng đã kiểm chứng

- ADR 0102 mục 4 (`docs/adr/0102-settings-two-sections-theme-and-builtin-stylesheets.md` dòng 87–91) chốt độc lập tuyệt đối: Theme điều khiển chrome, Stylesheet điều khiển canvas; "chọn preset tối không làm tối lớp vỏ app"; tiêu chí §6.3 (dòng 105) kiểm chứng điều đó. ADR 0102 vẫn là Proposed.
- Code trên `origin/main` (22d4a53): lưu Theme ở `kwanmind.theme` với `ThemeMode = auto|light|dark` (`src/lib/theme.ts` dòng 10; `contrast` cũ chuẩn hoá thành `dark`, ADR 0102 Q1 đã chốt); áp qua `data-theme` + `resolveEffectiveTheme` (tường minh thắng OS); OS đổi thì `watchSystemTheme` cập nhật sống khi đang `auto`. Preset lưu id trong `kwanmind.canvasStyles.v1.selected`; mỗi preset có họ sáng/tối cố định (5 sáng + 5 tối, ADR 0102 mục 1).
- Chiều ngược (Theme → preset) **đã có một nửa** trên main: lần chạy đầu (chưa lưu gì) preset mặc định khớp phía của theme hiệu lực (`firstRunPresetId`, `parseCanvasStylesWithMigration` trong `src/lib/canvas-styles.ts`). Nhưng đổi preset sau đó không bao giờ kéo chrome theo — đúng chỗ người dùng vấp.
- PR #409 **chưa gộp** (OPEN, branch `fix/stylesheet-preview-auto-align`): chỉ vẽ preview thu nhỏ thật theo dữ liệu preset + hiện đủ tên ở 360px; không đụng `theme.ts`, không tự-khớp chrome. ADR này không phụ thuộc PR #409 gộp trước hay không.
- GLOSSARY.md dòng 154–155 ghi rõ "Độc lập với Gam màu (Theme điều khiển lớp vỏ app…)" — dòng này phải sửa cùng phiên implement (xem mục 5).

## Quyết định

### 1. Đánh giá hai phương án

**Phương án A — giữ độc lập tuyệt đối như ADR 0102, chỉ sửa nhãn.** Ưu: đơn giản, đúng nghĩa "preset khoá sáng/tối của riêng canvas", không có trạng thái suy diễn. Nhược: chính là trạng thái trong ảnh chụp — người dùng không phân biệt được "Gam màu" (chrome) với "Bảng phong cách" (canvas) dù nhãn có ghi "Áp cho máy này" ở cả hai; họ phải thực hiện hai thao tác ở hai section để đạt một ý định ("cho app tối"). Sửa nhãn làm giảm nhầm lẫn nhưng không đáp ứng kỳ vọng đã biểu lộ; người dùng sẽ lặp lại phàn nàn này.

**Phương án B — preset điều khiển sáng/tối toàn app, trừ khi Theme đã được chốt tường minh.** Chọn preset sáng/tối thì chrome đi theo phía đó khi Theme đang ở Hệ thống/chưa chọn; người dùng vẫn tách riêng được bằng cách chọn tường minh Sáng hoặc Tối trong Gam màu. Ưu: khớp kỳ vọng người dùng trong thao tác thường gặp nhất (chọn preset là hành động chủ động mới nhất); vẫn giữ quyền tách lớp của ADR 0102 cho người chủ đích. Nhược: thêm một trạng thái suy diễn (chrome hiệu lực ≠ giá trị Theme đã lưu) — mục 3 định nghĩa chặt để không mơ hồ.

**Chốt: Phương án B.** ADR 0102 mục 4 bị thay thế ở điểm "chọn preset tối không làm tối lớp vỏ app" và §6.3 bị viết lại tương ứng (mục 4 dưới đây). Phần còn lại của mục 4 (mỗi preset tự mang họ sáng/tối cho canvas; Theme không bao giờ đổi màu canvas) giữ nguyên.

### 2. Mô hình chốt (một mô hình duy nhất)

- **Theme tường minh đã lưu** (`kwanmind.theme` = `light` hoặc `dark`): chrome theo Theme, **bất kể preset**. Chọn preset phía ngược lại chỉ đổi canvas, không đổi chrome.
- **Theme Hệ thống (`auto`) hoặc chưa lưu gì** (code hiện tại chuẩn hoá cả hai thành `auto` — `normalizeThemeMode`): chrome đi theo **họ sáng/tối của preset đang chọn**, không theo OS. Đây là trạng thái "preset lái".
- Chọn tường minh Sáng/Tối bất cứ lúc nào: lưu giá trị đó, trạng thái preset-lái kết thúc, chrome theo Theme từ đó.
- Chọn lại về Hệ thống: quay lại trạng thái preset-lái (chrome theo preset hiện tại).
- Canvas: luôn theo preset, không bao giờ theo Theme (giữ nguyên ADR 0102 mục 4).

### 3. Ma trận trường hợp cho implementer (định nghĩa chính xác)

| # | Theme đã lưu | Preset đang chọn | Chrome hiệu lực | Ghi chú |
|---|---|---|---|---|
| 1 | `light` / `dark` (tường minh) | bất kỳ | Theo Theme | Đổi preset không đổi chrome; đổi OS không đổi chrome |
| 2 | `auto` | preset sáng (1–5) | Sáng | Trạng thái preset-lái |
| 3 | `auto` | preset tối (6–10) | Tối | Trạng thái preset-lái — đúng kỳ vọng trong ảnh chụp |
| 4 | chưa lưu gì (lần đầu) | preset mặc định lần đầu | Theo phía preset mặc định đó | Giữ nguyên `firstRunPresetId` hiện có: preset lần đầu đã khớp OS/theme hiệu lực, nên khởi đầu không có gì lệch |

Hành vi tại các thời điểm chuyển đổi:

- **Đổi preset khi đang preset-lái** (Theme `auto`/chưa lưu): chrome đổi theo phía của preset mới **ngay lập tức, không tải lại trang** — cùng `applyTheme`/đồng bộ meta như đường đổi Theme hiện có. Không ghi đè giá trị đã lưu: `kwanmind.theme` vẫn là `auto` (hoặc vắng mặt).
- **Người dùng bấm Sáng/Tối tường minh**: lưu `light`/`dark` như hiện nay, preset-lái tắt. Bấm Hệ thống: lưu `auto`, preset-lái bật lại theo preset hiện tại.
- **Sau khi đã chốt tường minh, người dùng chọn preset phía ngược** (vd Theme lưu `light`, chọn Ngọc đậm): chrome **vẫn Sáng** — đây là escape hatch có chủ đích để tách lớp. Để không gây nhầm như ảnh chụp, section Bảng phong cách phải có một dòng gợi ý khi phía preset ≠ chrome hiệu lực, dạng: "Bảng phong cách chỉ đổi nền Bản đồ; bấm Gam màu → Tối (hoặc Hệ thống) để tối cả giao diện." (implementer chốt copy VI/EN cùng phiên, theo đúng lối ghi phạm vi hiện có ở GLOSSARY.)
- **OS đổi sáng/tối trong lúc preset-lái**: chrome **giữ theo preset**, không theo OS (preset là hành động chủ động sau cùng). Nhãn nút Hệ thống hiện ghi trạng thái OS ("đang Tối") — implementer phải đổi nhãn này khi preset-lái để không tự mâu thuẫn: ghi phía chrome thật đang hiệu lực, vd "Hệ thống (theo Bảng phong cách — đang Tối)". Khi đã chốt tường minh Sáng/Tối, nhãn Hệ thống giữ nguyên như hiện tại.
- **Theme `contrast` cũ trong kho**: chuẩn hoá thành `dark` tường minh như ADR 0102 Q1 hiện hành → rơi vào hàng 1, không preset-lái. Không đổi.
- **Kho Theme bị xoá/chưa có, preset đã lưu từ trước** (nâng cấp từ bản cũ): coi như `auto` → preset-lái theo preset đã lưu. Không có migration dữ liệu mới; không ghi thêm kho nào.

Ranh giới dữ liệu: phía sáng/tối của preset đọc từ chính dữ liệu preset dựng sẵn hiện có (trục "Sáng/Tối của canvas" trong ADR 0102 mục 1, 5 sáng + 5 tối) — implementer thêm trường suy diễn từ dữ liệu đó trong `builtin-stylesheets.ts`, không thêm trường màu mới.

### 4. Phần của ADR 0102 bị thay thế — chính xác

- **Bị thay**: ADR 0102 mục 4, câu "chọn preset tối không làm tối lớp vỏ app" và hệ quả "lớp vỏ tối + canvas sáng (hoặc ngược lại) là trạng thái hợp lệ" **trong chế độ preset-lái**; và điều §6.3 "đổi Stylesheet không đổi màu lớp vỏ app". Thay bằng: đổi Stylesheet **có** đổi màu lớp vỏ app khi Theme là `auto`/chưa lưu (mục 2–3 trên); chỉ khi Theme tường minh thì đổi Stylesheet không đổi chrome. Trạng thái lệch phía (vỏ sáng + canvas tối) vẫn là trạng thái hợp lệ, nhưng chỉ khi người dùng đã chốt Theme tường minh — lúc đó có dòng gợi ý ở mục 3.
- **Giữ nguyên không đổi**: mười preset và 5 trục khoá cứng của nó (mục 1), bỏ custom editor (mục 2), migration dữ liệu cũ (mục 3), Điều Theme không đổi canvas, cổng tương phản (ADR 0042/0069), stylesheet là dữ liệu theo máy không vào File bản đồ, và các bất biến mục 2/§6 còn lại. Theme vẫn đúng 3 lựa chọn (Q1 về `contrast` đã chốt trong code, không mở lại).

### 5. Hệ quả

- Phiên implement sửa: (a) hàm tính chrome hiệu lực ở `src/lib/theme.ts` (gộp phía preset khi mode `auto`), (b) điểm chọn preset trong popover Hiển thị phải áp lại chrome ngay, (c) nhãn nút Hệ thống + dòng gợi ý khi lệch phía, (d) GLOSSARY.md dòng Gam màu/Bảng phong cách bỏ câu "độc lập tuyệt đối" và ghi mô hình mới, (e) test: ma trận mục 3 (ít nhất 4 hàng + 2 chuyển đổi đổi preset/đổi OS khi preset-lái), và sửa test/tiêu chí §6.3 cũ nếu có.
- PR #409 (preview thu nhỏ) không xung đột: nó không đụng `theme.ts`. Preview trong section Bảng phong cách tiếp tục vẽ đúng canvas của preset; khi preset-lái, preview của app thật sẽ tối/sáng theo chrome mới — đã khớp kỳ vọng, không cần sửa preview.
- Đánh đổi chấp nhận: người dùng để Theme Hệ thống và đổi OS sẽ thấy chrome **không** theo OS nữa chừng nào đang preset-lái (nhãn Hệ thống phải nói rõ). Đây là giá của việc preset-lái là hành động chủ động cuối cùng; muốn OS lái lại thì bấm Hệ thống khi đang ở preset mặc định lần đầu, hoặc chốt Theme tường minh.

## Câu hỏi mở

Không còn câu hỏi mở cho phần này: ma trận mục 3 chốt mọi tổ hợp (Theme lưu/tự động/chưa lưu × preset đủ hai phía × OS đổi). Copy chính xác của nhãn Hệ thống mới và dòng gợi ý lệch phía do phiên implement chốt cùng test của nó, theo mẫu nhãn phạm vi hiện có.
