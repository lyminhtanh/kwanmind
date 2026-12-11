# ADR 0104: Điểm neo thị giác và cảm giác cao cấp trên canvas mobile

Status: Proposed (PO — phiên này chỉ lập kế hoạch, không sửa product code/CSS)

Ảnh nguồn (không đưa vào repo): ảnh chụp mobile sáng 2026-12-11 do người dùng cung cấp — node phẳng màu xám-trắng đều nhau trên nền xanh rất nhạt, floatbar pill nổi giữa nửa dưới che node, chữ trong nút floatbar vỡ dọc ("Thêm Chủ đề con" thành từng âm tiết, "Nhánh tập trung" vỡ chữ), dock dưới to hai hàng che gần 1/3 canvas, cảm giác chưa premium. Mô tả dưới đây tham chiếu ảnh đó bằng lời, không nhúng ảnh.

## 1. Chẩn đoán hiện trạng (đối chiếu ảnh + code hiện tại)

Đã kiểm chứng trên `origin/main` 8848963 và branch PR #373 (`feat/0102-settings-two-sections`, còn mở):

| Điểm neo / vấn đề | Hiện trạng trong ảnh | Căn cứ code |
|---|---|---|
| Neo gốc (Bản đồ đang ở đâu) | Không thấy gốc/căn: các node "3. Structured Error…", "Vhjb", "4. Customer-Friendl…", "5. Unknown Operati…" nằm rời rạc, đường nối mỏng xanh nhạt đi ra ngoài khung; người dùng không biết gốc ở hướng nào, đang pan/zoom tới đâu. Header chỉ có tên "Bản đồ mới" + toggle Bản đồ/Dàn ý. | `.km-stage` nền `--stage-bg` phẳng (`src/app/globals.css:78`, `tokens.css:155-164`); toggle header không chứa breadcrumb vị trí. |
| Neo đường dẫn/nhánh đang mở | Không có breadcrumb/minimap trong ảnh: không biết Chủ đề đang chọn thuộc nhánh nào, cấp nào, còn bao nhiêu anh em. Node chọn "4." chỉ khác bằng viền xanh đậm, không có tín hiệu đường dẫn. | Đã có `.km-minimap` (ADR 0094, `globals.css:568-580`) và crumbs ở rail (`.km-railcrumbs:161`) nhưng minimap ở góc trên-phải và mờ khi không hover — trên mobile ảnh không hiện; rail crumbs không hiện trên canvas mobile. |
| Neo lựa chọn (đang chọn node nào) | Viền xanh `--focus`/accent quanh node 4 là điểm neo duy nhất, nhưng độ sâu bằng 0: mọi node cùng `--shadow-node: 0 1px 2px rgba(0,0,0,.06)` (`tokens.css:113`), nền node `--node-bg` gần trùng nền stage → phẳng, khó phân biệt node chọn với node thường khi lướt nhanh. | `tokens.css:112-113`, `--radius-node:14px` dùng chung mọi cấp. |
| Neo điều hướng khi pan/zoom | Thanh zoom "83%" nằm trong dock dưới cùng, bị che bởi chính dock; không có chỉ báo vị trí viewport tương đối với toàn bản đồ. Pan bằng tay: mất phương hướng vì các node giống hệt nhau, không phân cấp thị giác theo Mức (gốc/Nhánh cấp 1/Chủ đề con). | `--text-node-branch:1rem`, `--text-node-leaf:0.875rem` (`tokens.css:131-132`) chênh lệch nhỏ; màu node không theo cấp/Mức chi tiết. |
| Floatbar che node + vỡ chữ | Floatbar pill trắng nổi giữa canvas, phủ lên node bên trái (thấy mép node "…mới" bị che sau pill), đồng thời nút "Thêm Chủ đề con" bị ép hẹp tới mức chữ vỡ dọc từng ký tự, "Nhánh tập trung" vỡ giữa từ. | `.km-floatbar` (`globals.css:283-284,317-320`): ở ≤480px giữ label bằng `--text-node-sub` + `overflow-wrap:anywhere` trên nút min-width `--control-min` 48px — label dài không vừa 48px nên vỡ dọc. Vị trí mobile cố định `bottom:204px` (`:428`) nên luôn đè lên vùng node giữa-dưới. |
| Dock dưới to, che canvas | Dock mở hai hàng (hàng nút hành động + hàng Gọn/Chi tiết/Đầy đủ + Thu phóng 83%) chiếm ~25% chiều cao màn hình; kết hợp floatbar ở 204px, nửa dưới màn hình gần như không dùng được để xem node. | `.km-dock`/`km-dock-narrow` (`globals.css:218-228,416-426`): mobile wrap hai hàng, nút tối thiểu 48px. |
| Phẳng/đều màu, thiếu phân cấp theo Mức | Mọi node cùng nền xám nhạt, cùng bo góc, cùng cỡ chữ tương đối; gốc không nổi bật; đường nối một màu xanh nhạt duy nhất dù hiện có token theo nhánh. | Preset hiện tại trên main (`.km-stage[data-s=sky/warm/night]`, `tokens.css:165-194`) chỉ đổi `--stage-bg/--node-bg/--edge` đơn sắc. PR #373 hợp nhất thành 10 preset `BUILTIN_STYLESHEETS` (`src/lib/builtin-stylesheets.ts`, ADR 0102): một preset có màu theo Nhánh (fill/outline/lines) nhưng preset "solid" (bright-white, warm-paper, sky-blue…) vẫn phẳng như ảnh — ảnh chụp đúng trường hợp solid + stage sky. |
| Cảm giác chưa premium | Không có lớp nền có chiều sâu (stage phẳng một màu), không phân biệt lớp nổi (dock/floatbar/node) ngoài một `--shadow` dùng chung, bo góc pill 999px tràn lan, khoảng cách nút trong floatbar chật. | `--shadow` một giá trị duy nhất (`tokens.css:31`), `--radius-pill:999px` cho cả dock và floatbar (`:120`). |

Audit liên quan đã có sẵn trong `audit/2026-12-11/` (A-desktop, B-mobile, C-detail) — các lát dưới đây phải chạy lại audit B-mobile sau mỗi lát, không cần tạo audit mới.

## 2. Hệ thống điểm neo thị giác đề xuất (định nghĩa bằng token, không hex ngoài hệ)

Mọi giá trị mới là **CSS variable trong `src/app/tokens.css`** (semantic/component, kế thừa ADR 0016), giá trị canvas lấy từ 10 preset của ADR 0102/PR #373 (`BUILTIN_STYLESHEETS[*].colors`: `bg, nodeBg, nodeText, line, root, progress, hullLine, hullFill` + `branchColors[]` khi mode fill/outline/lines). Cấm hex literal trong component/CSS ngoài token (AGENTS.md:22-23, learned rule design-token). Token mới đề xuất (tên là đề xuất, phiên implement chốt tên theo quy ước hiện có):

### 2.1 Neo gốc và đường dẫn
- **Neo gốc**: Chủ đề gốc luôn nhận `--root` của preset + token riêng `--text-node-root` (lớn hơn `--text-node-branch` một bước) và `--radius-node-root`; ở preset theo Nhánh, gốc giữ màu trung tính của preset (không lấy màu nhánh) để luôn nhận diện được.
- **Breadcrumb đường dẫn**: một hàng mảnh trên canvas mobile (dưới header, trên stage) hiển thị đường Gốc → … → Chủ đề đang chọn, mỗi đoạn là nút min-height `--control-min`, chữ `--text-control`; segment đang chọn dùng `--accent`/`--on-accent`. Bấm segment = pan tới node đó (hành vi đã có ở rail crumbs, tái dùng). Ẩn khi chưa chọn node nào.
- **Minimap luôn thấy trên mobile**: nâng `.km-minimap` từ hover-only lên: trên ≤560px luôn hiển thị thu nhỏ ở góc trên-phải stage (dưới header), viewport rect dùng `--ink`, node rect dùng `--topic-*-border` theo Nhãn màu hiện có (`globals.css:573-577`); chạm vào minimap = "Về gốc"/fit như hiện tại. Token kích thước: `--minimap-w` tính từ `--space-*`.
- **Neo lối ra ngoài khung**: khi đường nối của node đang chọn đi ra ngoài viewport, mũi/thẻ nhỏ ở mép canvas chỉ hướng (không thêm màu mới: dùng `--edge`/`--accent` của preset) — lát sau, xem §4 lát 6. Tối thiểu lát 1-5 chỉ cần breadcrumb + minimap + gốc nổi bật.

### 2.2 Neo lựa chọn
- Node đang chọn: viền `--focus` dày hơn một bước (token `--node-selected-ring` = màu, độ dày tính từ `--space-xs`/2… implementer chốt theo mục Q1) **cộng** bóng nổi `--shadow-node-selected` (sâu hơn `--shadow-node` hiện tại, dùng `rgba` từ token `--scrim`/`--shadow` họ màu — không sáng chế hex mới, chỉ đổi độ mờ/độ sâu của shadow token hiện có).
- Tổ tiên của node đang chọn khi bật Mức chi tiết thu gọn: đường nối và node dùng `--edge` đầy đủ; node ngoài đường dẫn dùng opacity `--branch-dim:0.25` / `--branch-dim-ancestor:0.55` đã có (`tokens.css:28-29`) — đây là neo đường dẫn bằng độ mờ, không cần màu mới.
- Nhãn tuỳ biến/import (Ảnh đại diện, Biểu tượng) giữ nguyên; neo lựa chọn không phụ thuộc màu Nhãn.

### 2.3 Neo điều hướng
- **Dock không che node**: mặc định mobile dock thu thành **một hàng** (hàng hành động chính) như trạng thái collapsed hiện có tương ứng ADR 0060; hàng thứ hai (Gọn/Chi tiết/Đầy đủ, Thu phóng) chuyển vào trong nút "…" của dock hoặc thành segmented thu gọn một hàng. Chiều cao dock mở phải ≤ một hàng `--control-min` + padding token.
- **Floatbar không che điểm click của node đang chọn**: floatbar neo theo node nhưng dịch lên trên/trên-phải sao cho tâm nút của nó không phủ lên khung node đang chọn; nếu hướng mặc định vượt mép màn hình thì lật xuống dưới/thay đổi phía (flip) — quy tắc flip chốt trong lát 2. Trên mobile floatbar không còn cố định ở `bottom:204px` mà neo theo node chọn; khi không có node chọn thì ẩn.
- **Tự ẩn khi cần xem**: trong lúc pan/zoom bằng tay (đang kéo stage), floatbar mờ xuống `--branch-dim` hoặc ẩn hẳn, hiện lại khi thả tay — giảm che khuất đúng lúc người dùng cần nhìn canvas. Chuyển động ẩn/hiện qua token thời lượng (§3), tắt hẳn khi `prefers-reduced-motion`.
- Chỉ báo zoom: giữ trong segmented của dock (một hàng) bằng `--text-caption`, không chiếm hàng riêng.

### 2.4 Phân cấp theo Mức (đây là neo của cấu trúc)
- Ba bậc chữ đã có: `--text-node-root` (mới, > branch) > `--text-node-branch` (1rem) > `--text-node-leaf` (0.875rem); bậc gốc–nhánh chênh ít nhất một bước token `--text-*`.
- Ba bậc nền: gốc `--root`-derived, Nhánh cấp 1 theo `branchColors`/mode của preset, Chủ đề con `--node-bg` của preset. Ở preset solid, phân cấp bằng độ đậm của `--node-text`/viền `--line` theo cấp (token theo cấp dùng `--ink`, `--muted`, `--line` hiện có) chứ không thêm màu ngoài preset.
- Bo góc theo cấp: `--radius-node-root` ≥ `--radius-node` (14px) ≥ `--radius-node-leaf` — chốt số cụ thể trong lát 3 bằng bước `--space-*`.

## 3. Cảm giác cao cấp theo token (không hardcode)

- **Độ sâu/phông nền**: stage giữ `--stage-bg` của preset (10 preset ADR 0102) nhưng thêm một lớp bóng rời rất nhẹ dưới dock/floatbar/minimap bằng `--shadow` hiện có tách thành hai bậc: `--shadow-raised` (dock, floatbar, minimap) và `--shadow-node`/`--shadow-node-selected` (node). Không dùng blur nền trừ khi Q2 chốt (xem §5).
- **Bo tròn có hệ thống**: chỉ dùng thang `--radius-control:12px`, `--radius-node:14px`, `--radius-pop:18px`, `--radius-panel:20px`, `--radius-sheet:24px`, `--radius-pill:999px` hiện có (`tokens.css:114-120`); pill chỉ còn cho segmented và nút tròn icon, không cho toàn bộ dock/floatbar khi mở hai hàng (dock một hàng được giữ pill).
- **Khoảng cách thoáng**: mọi khoảng cách trong dock/floatbar/minimap/breadcrumb dùng `--space-xs/sm/md/lg/xl`; mục tiêu chạm `--control-min:48px` giữ nguyên (ADR 0044-cta 48px), nhưng chữ trong nút không được ép vào 48px — label dài thì nút rộng theo chữ (`min-width` giữ 48, `width:auto`), xem lát 1.
- **Chữ theo cấp**: tokens `--text-caption/sm/control/base/node-sub/node-branch/node-leaf/lg/easy` hiện có; easy-read nhân `--text-scale` như hiện tại. Chữ nút floatbar tối thiểu `--text-node-sub`, cấm vỡ dọc bằng `overflow-wrap:anywhere` trên label (thay bằng `normal` + không ép chiều rộng).
- **Chuyển động nhẹ, có tôn trọng giảm chuyển động**: thêm token `--motion-fast`/`--motion-med` (thời lượng) và dùng easing mặc định của trình duyệt; mọi animation mới (minimap hiện, floatbar tự ẩn, pan tới node từ breadcrumb) phải có `@media (prefers-reduced-motion: reduce)` tắt chuyển động như tiền lệ `.km-minimap` (`globals.css:571`). Không thêm animation cho node khi pan thường.
- **Màu**: 100% qua token semantic (`--bg/--surface/--ink/--muted/--line/--accent/--chip/--focus`) cho chrome và qua `colors`/`branchColors` của 10 preset cho canvas. Khi PR #373 chưa merge, lát 1-2 làm trên token của main; lát 3+ (phân cấp theo Nhánh) chỉ bắt đầu sau khi #373 land hoặc làm song song bằng cách đọc `BUILTIN_STYLESHEETS` — xem điều kiện dừng §4.

## 4. Kế hoạch chia lát theo rủi ro tăng dần

Thứ tự: lát không đổi vị trí/hành vi trước (chữ, token), lát đổi vị trí/độ sâu sau. Mỗi lát một PR riêng, merge khi `test` xanh (theo AGENTS.md), chạy lại audit B-mobile ở 360px và 390px.

### Lát 1 — Chữ floatbar không vỡ (rủi ro thấp nhất)
- **Phạm vi**: `src/app/globals.css` (`.km-floatbar`, `.km-docklab`, media ≤480px dòng ~283-322), `src/components/studio/strings.ts` nếu cần rút gọn nhãn (giữ nguyên nghĩa theo GLOSSARY: "Thêm Chủ đề con", "Nhánh tập trung" — không đổi từ).
- **Thay đổi kỳ vọng**: nút floatbar rộng theo nhãn (`width:auto; min-width:var(--control-min)`), label `overflow-wrap:normal`, `white-space:nowrap` cho nhãn ngắn, gap tăng từ `--space-xs` lên `--space-sm`; floatbar tại 360px vẫn vừa một hàng bằng cách cho phép nút icon-only cho hành động phụ "…" — nhưng mọi nút có chữ phải đọc trọn trong tối đa 2 dòng và không vỡ giữa từ.
- **Test/e2e**: test đơn vị không đổi; e2e mobile 360px: chọn node, chụp floatbar, assert không phần tử label nào có `scrollWidth > clientWidth` theo chiều dọc bị cắt từng ký tự (kiểm tra bằng bounding box: chiều cao nút ≤ 2 dòng chữ + icon) và text "Thêm Chủ đề con"/"Nhánh tập trung" hiển thị đầy đủ; audit B-mobile 360-740-selected chụp lại.
- **Điều kiện dừng**: nếu 360px không chứa đủ 3 nút chữ + "…" ở một hàng mà không vỡ chữ thì **dừng và báo PO** phương án (chuyển "Nhánh tập trung" thành icon-only có nhãn khi mở detail, hoặc floatbar hai hàng có kiểm soát) — không tự ý rút từ khoá GLOSSARY.

### Lát 2 — Floatbar neo theo node, không che node đang chọn; tự mờ khi pan
- **Phạm vi**: `src/app/globals.css` (`.km-floatbar` mobile `bottom:204px` dòng ~428,705), component floatbar trong `src/components/mindmap-studio.tsx` (vị trí neo theo node đã có ở desktop), token `--motion-*` mới trong `tokens.css`.
- **Thay đổi kỳ vọng**: bỏ vị trí cố định theo dock trên mobile; floatbar đặt phía trên-phải node đang chọn, lật xuống dưới nếu chạm mép trên/mép phải; khi đang pan (stage có lớp dragging) floatbar opacity = `--branch-dim`, thả tay khôi phục; `prefers-reduced-motion` → không có chuyển động mờ, chỉ ẩn/hiện tức thời.
- **Test/e2e**: e2e 360px và 390px: chọn node ở giữa và node ở nửa dưới màn hình, assert tâm của mọi nút floatbar nằm ngoài khung (bounding box) của node đang chọn và điểm click giữa node vẫn click được (pan/select node khác không bị floatbar chặn); pan bằng touch rồi thả, assert floatbar hiện lại. Audit B-mobile selected.
- **Điều kiện dừng**: nếu neo theo node làm floatbar nhảy vị trí gây mất dấu khi node ở mép dưới (không còn phía lật hợp lệ trong một hàng) thì dừng, báo PO chọn mặc định neo dưới node hay thu thành nút tròn mở rộng.

### Lát 3 — Dock một hàng mặc định trên mobile
- **Phạm vi**: `src/app/globals.css` (`.km-dock`, `.km-dockw`, `.km-dock-narrow`, `.km-dock-collapsed` dòng ~185,218-228,416-432), logic collapsed/auto-collapse của dock trong `mindmap-studio.tsx` (ADR 0060), strings cho segmented.
- **Thay đổi kỳ vọng**: mobile mở app → dock đúng một hàng (hàng hành động: Ẩn thanh công cụ, Hoàn tác, Làm lại, Vừa khung, Về gốc, "…"); hàng Mức chi tiết (Gọn/Chi tiết/Đầy đủ) và Thu phóng nằm trong popover của nút "…" cuối dock, vẫn đủ 48px; nút "Ẩn thanh công cụ" giữ nguyên. Chiều cao vùng dock chiếm ≤ `--control-min` + padding hai đầu.
- **Test/e2e**: e2e 360px: mở bản đồ, assert dock cao ≤ 1 hàng + padding và nửa dưới canvas không bị dock phủ quá vùng đó (node ở cuối màn hình vẫn thấy một phần); đổi Mức chi tiết qua popover "…" và kiểm tra bản đồ đổi như trước; desktop dock hai hàng không đổi. Audit B-mobile canvas-clean.
- **Điều kiện dừng**: nếu ADR 0060/0048 (dock-header-status-labels) yêu cầu các nhãn trạng thái phải thấy ngay không qua popover thì dừng và xin PO chốt thứ tự ưu tiên nút trong một hàng.

### Lát 4 — Phân cấp thị giác theo Mức + neo lựa chọn sâu hơn (token-only)
- **Phạm vi**: `src/app/tokens.css` (thêm `--text-node-root`, `--radius-node-root/leaf`, `--shadow-raised`, `--shadow-node-selected`, `--motion-fast/med`), `src/app/globals.css` (node, node đang chọn, tổ tiên đang chọn dùng `--branch-dim*`), hằng cỡ chữ/radius node trong `src/lib/mindmap.ts` nếu export dùng chung (giữ export 14px/12px như ADR 0066 — chỉ đổi màn hình).
- **Thay đổi kỳ vọng**: gốc to và bo góc lớn hơn Nhánh; Nhánh đậm màu/viền hơn Chủ đề con ở preset solid; node đang chọn có vòng `--focus` + bóng `--shadow-node-selected`; tổ tiên được neo bằng độ mờ. Không đổi màu dữ liệu preset nào.
- **Test/e2e**: unit test token-parity (`tokens-parity.test.mjs`) xanh với token mới; kiểm tra tương phản ADR 0042 không regress (chữ ≥7:1, đường ≥3:1 — test `contrast.test.mjs`); e2e chụp 3 cấp node ở preset bright-white và sky-blue (sau #373: thêm một preset fill và một preset lines), assert gốc phân biệt được bằng mắt trong ảnh audit (PO duyệt ảnh, không assert pixel tự động).
- **Điều kiện dừng**: không bắt đầu lát này trước khi PR #373 merge **hoặc** được PO xác nhận làm trên branch có `BUILTIN_STYLESHEETS`; nếu preset solid không đạt tương phản khi phân cấp bằng độ đậm thì dừng, báo PO (đổi sang phân cấp bằng cỡ chữ + viền `--line` thay vì màu nền).

### Lát 5 — Breadcrumb đường dẫn + minimap luôn hiển thị trên mobile
- **Phạm vi**: `src/app/globals.css` (`.km-minimap` dòng ~568, `.km-railcrumbs`/`.km-crumb-btn`), component minimap và crumbs trong `mindmap-studio.tsx`, token `--minimap-w`.
- **Thay đổi kỳ vọng**: trên ≤560px minimap luôn hiện (không chờ hover/tap giữ), kích thước thu nhỏ, chạm = fit/Về gốc như hiện tại; breadcrumb một hàng dưới header chỉ hiện khi đang có node chọn, segment = tên Chủ đề rút gọn có ellipsis một dòng, segment cuối = node đang chọn (`--accent`), bấm segment pan tới node; cả hai không chiếm thêm chiều cao dock.
- **Test/e2e**: e2e 360px: chọn node sâu cấp 3, assert breadcrumb có đủ 3 segment và bấm segment cấp 1 pan đúng node; assert minimap thấy được không cần hover và viewport rect nằm trong minimap; desktop minimap hover như cũ không đổi; keyboard: breadcrumb là nút thật, focus được. Audit B-mobile selected + canvas-clean.
- **Điều kiện dừng**: nếu minimap luôn-hiện che node ở góc trên-phải tại 360px thì dừng, xin PO chốt minimap thu thành nút tròn "Tổng quan" mở lên khi chạm (thay vì luôn mở).

### Các lát sau (chưa chi tiết đến mức implementer không cần invent — cần PO chốt trước khi làm)
- **Lát 6 — Mũi chỉ hướng ra ngoài khung**: thẻ ở mép canvas khi Nhánh của node đang chọn nằm ngoài viewport. Cần chốt: hiện khi nào, bấm vào thẻ làm gì (pan một bước hay fit nhánh).
- **Lát 7 — Độ sâu nền stage theo preset**: gradient/điểm mờ nền stage bằng màu preset (chỉ khi Q2 chốt) và bóng rời cho dock/floatbar tách khỏi `--shadow` chung.
- **Lát 8 — Rà soát toàn bộ preset**: chạy đủ 10 preset × sáng/tối × 360/390/desktop, đối chiếu tương phản và ảnh audit; cập nhật README screenshots nếu đổi giao diện rõ rệt.

## 5. Câu hỏi mở (cần người dùng/PO chốt — không invent)

- **Q1 — Neo lựa chọn sâu tới đâu?** Vòng `--focus` dày bao nhiêu và bóng `--shadow-node-selected` sâu cỡ nào (ví dụ độ lệch/độ mờ)? Chỉnh trong lát 4 cần một con số hoặc một ảnh mẫu đã duyệt.
- **Q2 — Có dùng blur/gradient nền không?** Dock/floatbar mờ nền (backdrop blur) và/hoặc gradient nền stage theo preset có được dùng không, hay giữ phẳng tuyệt đối theo token hiện có? Ảnh hưởng hiệu năng mobile yếu.
- **Q3 — Thứ tự nút khi dock một hàng?** Lát 3 đề xuất hàng chính: Ẩn thanh công cụ, Hoàn tác, Làm lại, Vừa khung, Về gốc, "…". Mức chi tiết + zoom vào popover "…". Cần duyệt thứ tự này và xác nhận không nhãn trạng thái nào bắt buộc thấy ngay (ADR 0048).
- **Q4 — Minimap mobile luôn mở hay nút tròn?** Lát 5 đề xuất luôn mở thu nhỏ; phương án thay thế là nút tròn mở khi chạm. Cần chốt trước lát 5.
- **Q5 — Floatbar khi node ở mép dưới cùng?** Mặc định lật xuống dưới, che dock, hay thu thành nút tròn? Cần chốt trong lát 2 nếu trường hợp không có phía hợp lệ xảy ra.
- **Q6 — Breadcrumb chiếm chỗ ở đâu?** Dưới header (ăn chiều cao canvas) hay đè lên stage (đè node trên cùng)? Đề xuất dưới header trong lát 5, cần xác nhận.

## 6. Tiêu chí chấp nhận đo được (toàn đợt)

1. Ở 360px và 390px, với node đang chọn: **không nút nào của floatbar phủ lên điểm click giữa khung của node đang chọn**, và node đang chọn vẫn là node nổi bật nhất trên màn hình (vòng + bóng) ở mọi preset sáng.
2. **Không nhãn nào vỡ chữ**: mọi label trong floatbar/dock đọc trọn nghĩa trong tối đa 2 dòng tại 360px, không xuất hiện kiểu vỡ dọc từng ký tự như ảnh nguồn; kiểm bằng e2e bounding-box ở lát 1 và rà soát ảnh audit B-mobile mỗi lát.
3. **Dock mặc định mobile cao đúng một hàng** (≤ `--control-min` + padding token); phần canvas bị dock che không vượt quá vùng đó; ẩn thanh công cụ vẫn một chạm.
4. **Ba cấp node phân biệt được bằng mắt thường** trong ảnh audit ở preset solid sáng nhất (bright-white) và tối (night/high-contrast): gốc ≠ Nhánh ≠ Chủ đề con về cỡ chữ hoặc độ đậm/viền.
5. **Tương phản giữ nguyên cổng hiện có**: chữ ≥ 7:1 trên nền/node, đường phi chữ ≥ 3:1 (ADR 0042) — CI `contrast.test.mjs` và token-parity xanh ở mọi lát; không token nào dưới 7:1 chỉ vì độ sâu mới.
6. **Theme sáng/tối và cả 10 preset (ADR 0102) vẫn đúng**: đổi Theme không đổi canvas, đổi preset không đổi chrome; ảnh audit mobile chụp ở tối thiểu 3 preset (một solid sáng, một fill, một lines hoặc outline) đều đạt các điểm 1-4. Màu mới chỉ nằm trong `tokens.css`/dữ liệu preset, grep hex trong component không phát sinh literal mới.
7. `prefers-reduced-motion`: không có chuyển động (ẩn/hiện tức thời) — kiểm bằng e2e với media giả lập reduced-motion ở lát 2 và 5.
8. Lint/typecheck/unit/e2e xanh theo AGENTS.md trước mỗi PR lát; không sửa dữ liệu File bản đồ (đây là thay đổi hiển thị thuần).

## Hệ quả

Các lát 1-3 là thay đổi chrome mobile thuần, rủi ro thấp, làm được ngay trên main. Lát 4-5 đẹp hơn và rõ ràng hơn nhưng phụ thuộc 10 preset của ADR 0102 (PR #373) để không phải làm hai lần; thứ tự merge nên là #373 trước lát 4-5. Đánh đổi chủ đích: dock một hàng và breadcrumb/minimap luôn hiện lấy đi một ít không gian canvas ở trên/cạnh để đổi lấy việc người dùng không bao giờ mất phương hướng — đúng than phiền gốc trong ảnh. Quyết định nào đổi hành vi của ADR 0048/0060 (dock), ADR 0094 (minimap) hoặc ADR 0066 (cỡ chữ node màn hình) sẽ được ghi rõ trong PR của lát đó.

## Hình demo (mockup giả — không phải ảnh chụp app thật)

Bộ ảnh do agent vẽ bằng HTML/CSS (`docs/adr-0104-demo/index.html`, màu qua token `src/app/tokens.css`) và chụp lại bằng Playwright; trên từng ảnh có watermark “DEMO — KHÔNG PHẢI ẢNH THẬT”. Chi tiết và cách tạo lại: [`docs/adr-0104-demo/README.md`](../adr-0104-demo/README.md).

- Mobile 390×844, trạng thái thường: [`01-mobile-clean.png`](../adr-0104-demo/01-mobile-clean.png)
- Mobile 390×844, đã chọn Chủ đề (breadcrumb + floatbar neo theo node, không che node, không vỡ chữ): [`02-mobile-selected.png`](../adr-0104-demo/02-mobile-selected.png)
- Desktop 1440×900: [`03-desktop.png`](../adr-0104-demo/03-desktop.png)
- So sánh trước/sau (trước = mô phỏng ảnh nguồn): [`04-before-after.png`](../adr-0104-demo/04-before-after.png)
