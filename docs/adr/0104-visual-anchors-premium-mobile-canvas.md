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

- **Độ sâu/phông nền**: stage giữ `--stage-bg` của preset (10 preset ADR 0102) nhưng thêm một lớp bóng rời rất nhẹ dưới dock/floatbar/minimap bằng `--shadow` hiện có tách thành hai bậc: `--shadow-raised` (dock, floatbar, minimap) và `--shadow-node`/`--shadow-node-selected` (node). Không dùng blur nền (Q2 đã chốt “không” ở §9).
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
- **Lát 6 — Mũi chỉ hướng ra ngoài khung**: thẻ ở mép canvas khi Nhánh của node đang chọn nằm ngoài viewport. Đã chốt ở §8 (hiện theo Chủ đề đang chọn; bấm = pan một bước; tối đa 2 thẻ/né minimap+floatbar; mất neo có điều kiện) + Q7 mở cho người dùng.
- **Lát 7 — Độ sâu nền stage theo preset**: đã chốt ở §9 (Q2): **không** gradient/blur; độ sâu bằng nền phẳng `--stage-bg` của preset + `--shadow-raised` cho dock/floatbar + opacity `--branch-dim` cho vùng ngoài focus (đã có ở lát 4).
- **Lát 8 — Rà soát toàn bộ preset**: chạy đủ 10 preset × sáng/tối × 360/390/desktop, đối chiếu tương phản và ảnh audit; cập nhật README screenshots nếu đổi giao diện rõ rệt.

## 5. Câu hỏi mở (cần người dùng/PO chốt — không invent)

- **Q1 — Neo lựa chọn sâu tới đâu?** Vòng `--focus` dày bao nhiêu và bóng `--shadow-node-selected` sâu cỡ nào (ví dụ độ lệch/độ mờ)? Chỉnh trong lát 4 cần một con số hoặc một ảnh mẫu đã duyệt.
- **Q2 — Có dùng blur/gradient nền không?** Đã chốt ở §9 (lát 7): **không** — giữ phẳng bằng token hiện có; đổi quyết định này cần spike đo hiệu năng theo §9.5 trước, không làm chui trong lát nào.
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

## 7. CTA theo cách Kwantalk (đơn giản, sạch, vẫn dễ điều khiển) — bổ sung 2026-12-11, PO

> Hình thức: **mục riêng trong ADR 0104 này, không lập ADR mới.** Lý do: đây là tinh chỉnh §3 (hệ CTA) của chính ADR 0104 — không thay quyết định neo/độ sâu của §2, không đổi hành vi (vẫn một hành động chính mỗi ngữ cảnh, vẫn 48px ADR 0044). Theo quy ước repo, ADR mới chỉ lập khi một quyết định cũ bị thay bằng quyết định ngược (vd ADR 0066 thay sàn chữ của 0061); ở đây chỉ thêm một tầng phong cách lên trên hệ đã chốt. Nếu implementing phát hiện phải đổi hành vi/thứ tự nút đã chốt ở lát 1–3 thì dừng, lập ADR amending riêng trước khi sửa code.

Ảnh nguồn thứ hai (không đưa vào repo, chỉ tham chiếu bằng lời): (a) Thư viện Kwantalk sáng — nút chính đen tròn đặc “▶ Tiếp tục” cạnh tên bài, “▶ Phát” nền xám nhạt cho bài chưa bắt đầu, pill lọc “Tất cả 17 bài” đen đặc / các pill khác trắng viền nhạt, thẻ bài trắng bo góc lớn, khoảng trắng thoáng, một nút ⋯ duy nhất mỗi thẻ; (b) Cài đặt Kwantalk tối — mỗi toggle là một hàng: chữ bên trái căn đều, mô tả phụ nhỏ một–hai dòng dưới chữ, công tắc tròn lớn bên phải, đường kẻ phân hàng mảnh, khoảng trắng đều. Câu hỏi PO: “What if chuyển phong cách CTA về đơn giản và sạch như Kwantalk nhưng vẫn giữ được dễ điều khiển” — tức áp cách Kwantalk (một hành động chính pill đậm đơn sắc icon+chữ một dòng, hành động phụ nhẹ hơn, hàng toggle sạch) lên các cụm CTA hiện tại của Kwanmind (floatbar, dock, nút trong panel/menu), vẫn giữ vùng chạm ≥48px theo `--control-min`, nhãn không vỡ chữ ở 360px, phân biệt bằng chữ/icon chứ không chỉ màu.

### 7.1 Đối chiếu: điểm nào của Kwantalk áp được trực tiếp, điểm nào không

| Điểm Kwantalk (từ ảnh) | Áp cho Kwanmind được không | Căn cứ |
|---|---|---|
| **Một nút chính đậm, đơn sắc, icon+chữ một dòng** (“▶ Tiếp tục” đen đặc trên thẻ bài đang học; “Tất cả 17 bài” đen đặc trong hàng lọc) | **Được — áp trực tiếp, nhưng mỗi cụm chỉ một nút chính.** Floatbar của node chọn hiện có nhiều nút chữ ngang hàng (`globals.css:287,291,326`: icon trên, nhãn dưới bằng `.km-docklab`), không nút nào nổi bật hơn nút nào → mắt không biết bắt đầu từ đâu. Cho hành động hay-dùng-nhất của ngữ cảnh làm pill đậm (`--ink` nền / `--bg` chữ, hoặc `--accent`/`--on-accent` khi đó là hành động tạo mới), còn lại pill nhạt. | Kwantalk thẻ bài chỉ có đúng một việc chính (Tiếp tục/Phát) → một nút đậm là đủ tín hiệu. Kwanmind floatbar có nhiều việc thật trên một Chủ đề (danh sách lệnh ở `NodeActionsMenu`/floatbar: Thêm Chủ đề con, Thêm dòng ngang hàng, Ô việc, Thu/mở, Nhánh…) nên không thể “một nút đậm cho mọi việc” — xem điểm không áp được bên dưới. |
| **Hành động phụ nhẹ hơn hẳn**: “▶ Phát” xám nhạt, pill lọc chưa chọn trắng viền nhạt, “+ Nhãn” nét đứt | **Được.** Đây chính là cầu thang thị giác Kwanmind đang thiếu: hiện floatbar/dock mọi nút cùng một nền `--bg` + viền `--line` (`globals.css:226,287`), chỉ phân biệt bằng chữ. Thêm bậc “phụ” bằng token `--chip` (nền) / `--muted` (chữ phụ) đã có, không cần màu mới. | — |
| **Hàng toggle sạch**: chữ trái, mô tả phụ dưới chữ, công tắc/phill trạng thái bên phải, hàng cao đều, đường kẻ mảnh (ảnh Cài đặt tối) | **Được, và Kwanmind đã có sẵn một nửa**: `.km-togglepill` (Bật ✓/Tắt, `globals.css:378-379`, ADR 0066) đã là pill chữ rõ trạng thái ≥48px; thiếu là nhịp hàng và dòng mô tả phụ đều như Kwantalk. Áp nhịp hàng cho Ngăn chi tiết và menu ⋯ (xem §7.3), không đổi cơ chế toggle. | Ảnh Cài đặt: toggle tắt hiện vòng tròn tối ở phải, bật hiện quả cầu mint — trạng thái đọc bằng vị trí+chữ mô tả, không chỉ màu. |
| **Thẻ trắng bo góc lớn, khoảng trắng thoáng, chữ to** (Thư viện sáng) | **Áp một phần.** Bo góc và khoảng thoáng đã có thang token (`--radius-panel:20px`, `--space-*`); không theo Kwantalk ở chỗ thẻ bài tĩnh — bề mặt chính của Kwanmind là canvas có node đang kéo/pan, không phải danh sách thẻ cuộn. Tính “thoáng” áp cho chrome (dock/floatbar/panel) chứ không nới node. | Canvas ≠ danh sách bài (xem dưới). |
| **Một nút ⋯ duy nhất mỗi thẻ** | **Không áp nguyên xi.** Kwanmind một Chủ đề có nhiều hành động thật đồng thời (xem/sửa Định nghĩa, thêm con/ngang hàng, Ô việc, Thu/mở, Nhánh tập trung, menu ngữ cảnh — GLOSSARY “Menu ngữ cảnh”, ADR 0049). Thu tất cả vào một ⋯ sẽ giấu hành động hay-dùng sau một lần chạm thêm và phá lát 1–3 (nhãn không vỡ, floatbar neo node). Giữ: một hành động chính đậm hiện chữ + các hành động còn lại hiện chữ nhỏ hơn hoặc vào ⋯ có nhãn, không icon-trần. | Bằng chứng: floatbar hiện tại (`strings.ts:29`: floatChild/floatSibling/floatDone/floatToggle/floatBranch) — năm việc khác nhau trên cùng một Chủ đề; Kwantalk thẻ bài chỉ có một việc (phát). |
| **Nút chính đen đặc tuyệt đối** (đen tuyền cả khi nền tối) | **Không áp nguyên xi.** Ở Gam màu tối, đen đặc trên đen mất viền và phá tương phản cổng ADR 0042 (chữ ≥7:1). “Đậm đơn sắc” trong Kwanmind = cặp token `--ink`/`--bg` (đảo theo theme) hoặc `--accent`/`--on-accent`, đã qua cổng tương phản — không copy màu đen/của Kwantalk vào token. | `tokens.css:18-26,45-53`: mọi cặp chữ/nền chrome đi qua token semantic theo sáng/tối. |
| **Ít chữ, chủ yếu icon** trên các nút phụ (hàng dưới Thư viện: Học/Lịch ôn/Thư viện/Cài đặt là icon+chữ dưới; nhưng ⋯ và “+ Nhãn” là ký hiệu) | **Không áp cho nút hành động chính/phụ của Kwanmind.** ADR 0044 + GLOSSARY “Nhãn nút (CTA label)”: nhãn chữ ngắn thấy ngay, không phải hover. Kwantalk ⋯ một mình vẫn là ngoại lệ chấp nhận được khi thẻ đã có nút chính có chữ kề bên; Kwanmind giữ nguyên quy tắc: nút có chữ thì chữ đọc trọn, nút chỉ-icon chỉ cho thu hồi/đóng ⋯ đã có nhãn `aria-label`. | — |

**Kết luận đối chiếu:** theo Kwantalk ở *cầu thang thị giác* (một chính đậm → phụ nhạt → icon thu hồi, hàng toggle có nhịp và mô tả phụ), không theo ở *số lượng hành động* (mỗi thẻ/object của Kwanmind có nhiều việc thật hơn thẻ bài) và không copy màu tuyệt đối (qua token theo theme). Đây là điểm “không nên theo” ghi rõ bằng chứng từ ảnh + code như bảng trên; không ép theo.

### 7.2 Hệ thống CTA chốt (định nghĩa bằng token, không hex ngoài hệ)

Bốn loại nút, mỗi loại một việc. Mọi loại: vùng chạm tối thiểu `--control-min:48px` (`tokens.css:117`, ADR 0044), chữ `--text-control` (0.875rem) trở lên cho nút có chữ chính, nhãn phụ không nhỏ hơn `--text-caption`, bo góc `--radius-control:12px` cho nút chữ trong cột, `--radius-pill:999px` chỉ cho pill một dòng và segmented — tinh chỉnh §3 dòng “pill chỉ còn cho segmented và nút tròn icon”: pill một dòng có chữ nay được phép cho nút chính/phụ, với điều kiện chữ một dòng và không vỡ (kiểm ở 360px theo §7.4).

| Loại | Hình | Token nền/chữ | Kích thước chạm tối thiểu | Khi nào dùng |
|---|---|---|---|---|
| **Chính** | Pill đậm đơn sắc, icon + chữ **một dòng**, không nhãn dưới icon | Nền `--ink`, chữ `--bg`; nếu hành động là tạo mới nổi bật thì nền `--accent`, chữ `--on-accent` (`tokens.css:22-23`). Một trong hai, chốt tại nơi dùng, không cả hai trong cùng cụm | Cao ≥ `--control-min`; rộng theo chữ (`width:auto`), padding inline ≥ `--space-sm`; chữ một dòng, `overflow-wrap:normal`, không ép vào 48px (giữ lát 1) | Đúng **một** hành động hay-dùng-nhất / hành động tiếp tục-thủ tục của ngữ cảnh: “Tiếp tục” trong Thư viện Kwanmind (đã có), “Thêm Chủ đề con” trên floatbar của Chủ đề đang chọn, “Lưu/Áp dụng” trong panel đang sửa. Không dùng cho hành động phá huỷ (phá huỷ giữ hàng riêng kèm xác nhận như hiện tại) |
| **Phụ** | Pill nhạt, icon + chữ một dòng (hoặc chữ không icon khi cụm đã đông) | Nền `--chip`, chữ `--ink`; trạng thái bị chặn giữ `--muted` + lý do chữ như “Nút bị chặn” (GLOSSARY) | Cao ≥ `--control-min`; rộng theo chữ | Việc cùng cấp với việc chính nhưng ít dùng hơn: các nút còn lại của floatbar, “Phát” cho bài chưa bắt đầu, pill lọc chưa chọn, nút phụ trong Ngăn chi tiết |
| **Icon thu hồi/đóng** | Nút vuông/icon tròn, không chữ | Nền trong suốt hoặc `--chip`, icon `--ink`; buộc có `aria-label`/`title` đầy đủ | ≥ `--control-min` × `--control-min` (vuốt trúng kể cả khi hình nhỏ) | Chỉ hành động thu hồi/đóng/mở rộng đã học thuộc: “…” mở menu, × đóng panel/popover, ‹/› chuyển trang con trong ⋯, thu/mở Nhánh khi đã có nhãn ở nơi khác. **Không** dùng icon-trần cho hành động chính/phụ lần đầu |
| **Toggle hàng** | Một hàng: nhãn trái đậm + mô tả phụ một–hai dòng ngay dưới nhãn (`--muted`, `--text-sm`), điều khiển bên phải là `.km-togglepill` chữ “Bật ✓/Tắt” (hoặc switch có chữ trạng thái kề bên) | Hàng nền trong suốt/`--surface`, đường kẻ `--line` mảnh giữa các hàng; pill bật `--accent`/`--on-accent`, tắt `--surface`/`--muted` như `globals.css:378-379` hiện tại | Hàng cao ≥ `--control-min`; pill ≥ `--control-min` cao, ≥3.5rem rộng như hiện tại | Mọi bật/tắt có mô tả hệ quả (ảnh Cài đặt Kwantalk): các toggle Học và tập trung trong Ngăn chi tiết, toggle Hiển thị, “Dễ đọc”. Trạng thái luôn có chữ (Bật/Tắt hoặc ✓) — không chỉ màu/vị trí quả cầu |

Nguyên tắc chung (áp cho cả bốn loại):
- **Phân biệt bằng chữ/icon trước, màu sau.** Hai nút cùng cụm phải khác được khi nhìn lướt bằng icon + động từ đầu nhãn, không chỉ khác nền. Cặp trạng thái bật/tắt phải có chữ.
- **Một dòng chữ** cho nút chính/phụ. Nhãn dài tới mức không một dòng ở 360px thì nút đó xuống loại phụ có nhãn hai dòng tối đa (lát 1 đã chốt: không vỡ giữa từ, không vỡ dọc từng ký tự) hoặc vào ⋯ — không co chữ dưới `--text-caption`.
- **Không màu Kwantalk.** “Đen đặc” của Kwantalk dịch qua `--ink`/`--bg` theo Gam màu; không thêm token đen tuyền mới. Mọi cặp nền/chữ mới phải qua cổng tương phản ADR 0042 (chữ ≥7:1, đường ≥3:1).
- Màu Nhãn màu/hull theo Nhánh trên canvas không thuộc hệ CTA này — chrome chỉ dùng token semantic, canvas giữ preset ADR 0102.

### 7.3 Áp vào từng cụm hiện tại

**Floatbar của Chủ đề đang chọn (đổi — thay đổi chính của đợt này).** Hiện tại: mọi nút cùng nền, icon trên + nhãn dưới (`.km-docklab`, `globals.css:291-292,322,326-327`), neo theo node đã chốt ở lát 2 (#387). Đổi sang cầu thang Kwantalk *bên trong* hàng pill đã neo đó: nút “Thêm Chủ đề con” (hành động tạo hay-dùng nhất trên Chủ đề đang chọn) thành **Chính** — pill đậm, icon+chữ một dòng (“＋ Thêm Chủ đề con” chữ đầy đủ ở desktop; ở 360px giữ nguyên chữ theo lát 1, không rút thành “Thêm con” — nếu không vừa một hàng thì hàng cho phép nút chính một dòng + các nút phụ thu gọn theo §7.4 chứ không vỡ chữ chính). Các nút còn lại (Thêm dòng ngang hàng, Ô việc, Thu/mở, Nhánh tập trung) thành **Phụ** (pill `--chip`, icon+chữ một dòng ngắn, nhãn đổi từ dạng icon-trên-chữ-dưới sang một dòng khi chiều rộng cho phép, giữ hai dòng tối đa như lát 1 khi hẹp). Nút “…” mở **Menu ngữ cảnh** giữ loại **Icon thu hồi** (đã có nhãn `aria-label`, ADR 0049). Không đổi vị trí neo/flip/tự mờ khi pan của lát 2, không đổi danh sách lệnh.

**Dock mobile (giữ nguyên cấu trúc lát 3, chỉ đổi bậc thị giác của segmented).** Lát 3 (#391) đã chốt dock một hàng, Mức chi tiết + zoom vào popover “…” — **không làm lại**. Phần theo Kwantalk chỉ là cầu thang trong segmented `.km-seg` (`globals.css:57-59`, `Dock.tsx:134-141,198-201`): mức đang chọn là pill đậm (`--ink`/`--bg`), hai mức còn lại pill nhạt (`--chip`/`--muted`) — đúng hình pill lọc của Kwantalk (“Tất cả 17 bài” đậm, các pill khác nhạt) nhưng đã có chữ Gọn/Chi tiết/Đầy đủ và `aria-pressed` nên không rơi vào lỗi chỉ-màu. Các nút hành động của dock (Ẩn thanh công cụ, Hoàn tác, Làm lại, Vừa khung, Về gốc) giữ loại **Phụ/icon có nhãn dưới** như hiện tại: dock không có một “việc chính” duy nhất như thẻ bài Kwantalk, ép một nút đậm sẽ gây hiểu nhầm đó là CTA của cả Bản đồ. Lý do giữ nguyên ghi tại đây để implementing không tự thêm nút đậm vào dock.

**Hàng nút trong Ngăn chi tiết (đổi nhịp hàng, giữ cơ chế).** Áp hình hàng toggle của ảnh Cài đặt Kwantalk cho các khối đã có sẵn: các toggle Học và tập trung (`NotePanel.tsx:413`, `km-togglepill`), nhóm Kiểu hiện và Ảnh & liên kết (GLOSSARY “Ngăn chi tiết”: disclosure ≥48px, nhãn nhóm + tóm tắt “Đã có: …”). Mỗi hàng toggle: nhãn trái + một dòng mô tả phụ ngay dưới nhãn khi hàng có hệ quả cần nói (mẫu đã có ở các nút lưu/xuất một dòng hệ quả, ADR 0078), pill Bật/Tắt bên phải cùng trục đứng với nhãn, đường kẻ `--line` mảnh giữa các hàng, nhịp dọc bằng `--space-*`. Nút hành động trong panel (Đọc to, tốc độ 0.75x–1.5x ở `NotePanel.tsx:261,282`, chọn Ngôn ngữ `.km-seg`) giữ nguyên loại: segmented Ngôn ngữ theo cầu thang đậm/nhạt như dock; nút Đọc to là **Phụ** có chữ, không lên **Chính** vì nó là toggle phát/dừng chứ không phải bước tiếp theo của quy trình.

**Menu More / ⋯ (giữ nguyên cấu trúc, đổi nhịp hàng theo Kwantalk ở mức nhấn).** Cấu trúc ba nhóm “Xem màn hình / Làm với Bản đồ này / Lưu và xuất file”, hàng Bố cục, trang con trong ⋯ (GLOSSARY, ADR 0055/0060/0067) **giữ nguyên** — đây là danh sách lệnh dài, không phải cụm CTA, nên không áp “một nút đậm”. Chỉ áp nhịp hàng sạch của ảnh Cài đặt: mỗi hàng lệnh một dòng nhãn trái rõ, mô tả phụ (`--muted`) ngay dưới khi hàng cần nói hệ quả, dấu `›` ở mép phải cho hàng mở trang con như hiện tại, pill trạng thái (vd Dễ đọc Bật ✓/Tắt) căn phải cùng hàng. Nút “← Quay lại — Xem thêm” ≥48px giữ loại **Phụ** có chữ. Không thêm nút đen đặc vào menu ⋯.

**Thư viện Kwanmind (đối chiếu sẵn có, không đổi trong đợt này).** Hàng bài trong Thư viện về bản chất giống thẻ bài Kwantalk (một việc chính mở bài), nhưng mở bài là chạm cả hàng (đã có), không có nút “Tiếp tục” riêng từng hàng như Kwantalk — đợt này **không thêm** nút chính vào hàng Thư viện; PO chốt riêng nếu muốn. Đợt này chỉ áp cầu thang cho floatbar, segmented của dock và nhịp hàng của Ngăn chi tiết/menu ⋯.

### 7.4 Tiêu chí chấp nhận đo được (bổ sung cho §6, ở 360px và desktop)

1. **Một nút Chính mỗi cụm** có chữ: floatbar có đúng một nút nền đặc (`--ink` hoặc `--accent`); không cụm nào có hai nút đặc cạnh nhau (kiểm bằng e2e đếm nút có nền đặc trong floatbar = 1 khi có Chủ đề chọn; segmented dock/Ngăn chi tiết đúng một mục đậm). Dock không có nút đặc (giữ nguyên như §7.3).
2. **Chữ không vỡ**: ở 360px và 390px, chữ của nút Chính và nút Phụ trong floatbar/dock/Ngăn chi tiết đọc trọn trong tối đa 2 dòng, không vỡ giữa từ, không vỡ dọc từng ký tự (kế thừa kiểm e2e bounding-box của lát 1); nút Chính một dòng ở desktop ≥1024px.
3. **Không che node**: floatbar giữ neo/flip của lát 2 (#387) — tâm nút (kể cả nút Chính mới đậm và rộng hơn) nằm ngoài khung Chủ đề đang chọn ở 360px, kể cả node ở mép dưới; dock giữ chiều cao một hàng của lát 3 (#391).
4. **Tương phản giữ nguyên cổng ADR 0042**: cặp nền/chữ của cả bốn loại nút đạt chữ ≥7:1 trên nền của nó ở cả Gam màu sáng và tối (`contrast.test.mjs` xanh); nút Chính bị chặn/disabled (nếu có) vẫn đọc được lý do bằng chữ, không chỉ mờ.
5. **Chạm một tay**: mọi nút của bốn loại vẫn ≥ `--control-min` (48px) cả hai chiều vùng chạm hiệu dụng; khoảng cách giữa hai nút kề nhau ≥ `--space-xs` để không chạm nhầm khi dùng một tay ở 360px.
6. **Phân biệt không chỉ bằng màu**: đổi Gam màu sáng/tối không làm mất thứ bậc Chính/Phụ (thứ bậc nằm ở độ đậm nền **và** vị trí đầu hàng/động từ nhãn); tắt màu (forced-colors) vẫn nhận diện được nút Chính bằng thứ tự đọc và chữ.
7. Không hex literal mới ngoài `tokens.css`; màu Kwantalk không xuất hiện trong code. Audit B-mobile (360px, selected + canvas-clean) và một ảnh desktop chụp lại mỗi lát thay đổi thị giác.

### 7.5 Kế hoạch chia lát tiếp theo nếu được chốt (để implementer không phải invent)

Thứ tự rủi ro tăng dần, mỗi lát một PR riêng, merge khi `test` xanh theo AGENTS.md, chạy lại audit B-mobile ở 360px/390px sau mỗi lát. Cả đợt này là lát “CTA-1..3” nối tiếp lát 1–3 của §4 (đã merge: #383 nhãn không vỡ, #387 neo floatbar, #391 dock một hàng) — không làm lại phần cấu trúc/vị trí của các lát đó.

- **Lát CTA-1 — Cầu thang trong floatbar (đổi thị giác, rủi ro thấp).** Phạm vi: `src/app/globals.css` (`.km-floatbar`, `.km-docklab` ~287–334) và nơi render nút floatbar trong `src/components/mindmap-studio.tsx`/`NodeActionsMenu.tsx`. Thay đổi: “Thêm Chủ đề con” thành pill Chính (nền `--ink`/`--bg`, icon+chữ một dòng); các nút còn lại thành Phụ (`--chip`); giữ neo/flip/pan-dim của lát 2 nguyên vẹn; cập nhật test nhãn floatbar nếu bố cục icon-trên-chữ-dưới thay bằng một dòng. Test: e2e 360px đếm đúng một nút đặc, nhãn Chính đọc trọn, tâm nút ngoài khung node chọn; audit B-mobile selected.
- **Lát CTA-2 — Segmented đậm/nhạt theo Kwantalk (token/CSS thuần).** Phạm vi: `src/app/globals.css` (`.km-seg` ~57–59 và các biến thể trong dock/Ngăn chi tiết/Hiển thị). Thay đổi: mục đang chọn nền `--ink` chữ `--bg`, mục còn lại `--chip`/`--muted`; giữ `aria-pressed`, giữ chữ Gọn/Chi tiết/Đầy đủ và nhãn zoom. Test: contrast gate cho cặp mới ở sáng/tối; e2e đổi Mức chi tiết qua popover dock vẫn đúng như lát 3; chụp audit dock + Ngăn chi tiết.
- **Lát CTA-3 — Nhịp hàng toggle cho Ngăn chi tiết và menu ⋯ (rủi ro trung bình: chạm nhiều hàng).** Phạm vi: `src/app/globals.css` (`.km-togglepill` ~378, hàng của `.km-rail`/menu ⋯) và markup hàng toggle trong `NotePanel.tsx` + menu ⋯ trong `mindmap-studio.tsx`. Thay đổi: hàng toggle có nhãn trái + dòng mô tả phụ (chỉ thêm mô tả cho hàng chưa có, bằng chữ đã có trong strings — không sáng chế từ mới ngoài GLOSSARY), pill Bật/Tắt căn phải, đường kẻ `--line` giữa hàng; hàng lệnh ⋯ giữ cấu trúc ba nhóm và `›`, chỉ chuẩn nhịp. Test: e2e mở Ngăn chi tiết ở 360px xác nhận pill vẫn bấm được, trạng thái Bật/Tắt đọc bằng chữ, hàng không che nút của hàng dưới khi cuộn; audit B-mobile detail. **Điều kiện dừng:** nếu nhịp hàng mới làm Ngăn chi tiết dài thêm khiến nút lưu/xuất hay nút Xong bị đẩy khỏi tầm một tay ở 360px thì dừng, báo PO (rút mô tả phụ còn một dòng) — không tự cắt chữ mô tả đã có.
- **Không làm trong đợt này:** nút Chính trên hàng Thư viện, đổi danh sách lệnh floatbar/menu, đổi vị trí neo của lát 2 hay cấu trúc một hàng của lát 3, thêm màu/token đen-tuyền kiểu Kwantalk.

Nếu PO không duyệt cầu thang Chính/Phụ này thì giữ nguyên hiện trạng lát 1–3 — mục §7 chỉ là kế hoạch, không tự triển khai.

## 8. Lát 6 — Thẻ ở mép canvas chỉ hướng ra ngoài khung: quyết định chốt (bổ sung 2026-12-12, PO)

> Hình thức: **mục riêng trong ADR 0104 này, không lập ADR mới** — cùng lý do §7: §8 chỉ cụ thể hoá dòng “Lát 6” đã có ở §4 (mục “Các lát sau”) và neo lối ra §2.1, không thay quyết định nào của §2–§7. Đánh giá trước đó ghi lát 6 “chưa đủ sạch” vì thiếu ba quyết định (a) hiện khi nào, (b) bấm thẻ làm gì, (c) một thẻ mỗi hướng hay một thẻ tổng; mục này chốt cả ba, cộng (d) hệ quả mất neo theo dõi. Nếu implementing phát hiện phải đổi hành vi đã chốt ở lát 1–5 thì dừng, lập ADR amending riêng trước khi sửa code (quy ước §7).

“Thẻ mép” dưới đây = thẻ nhỏ ở mép canvas (§2.1 “Neo lối ra ngoài khung”), phân biệt với minimap (lát 5) và breadcrumb: thẻ mép trả lời “nhánh của Chủ đề đang chọn còn đi tiếp hướng nào ngoài khung”, minimap trả lời “tôi đang ở đâu trong toàn Bản đồ”, breadcrumb trả lời “đường về gốc”. Ba neo này không thay nhau.

### 8.1 (a) Hiện khi nào — chỉ theo Chủ đề đang chọn, không theo mọi nhánh ngoài view

**Quyết định: thẻ mép chỉ hiện khi ĐÃ có Chủ đề đang chọn, và chỉ cho nhánh/đường nối của chính Chủ đề đó (hoặc tổ tiên trực tiếp của nó) cắt ra ngoài viewport.** Cụ thể, một thẻ hiện ở một mép khi đường nối từ Chủ đề đang chọn tới (i) một Chủ đề con còn ngoài khung, hoặc (ii) Chủ đề cha/điểm neo về gốc nằm ngoài khung — tính theo hướng mép mà đường nối đó đi qua. Chưa chọn Chủ đề nào → không thẻ mép nào (kể cả khi có nhánh ngoài khung). Nhánh không thuộc đường dẫn của Chủ đề đang chọn → không thẻ, dù nằm ngoài khung.

Lý do (neo thị giác + premium): thẻ mép là neo của *lựa chọn hiện tại*, cùng họ với breadcrumb/floatbar — cả hai đã chỉ tồn tại khi có Chủ đề chọn (§2.1, lát 2, lát 5). Hiện thẻ cho mọi nhánh ngoài view biến mép canvas thành hàng chỉ báo nhiễu vĩnh viễn, tranh chỗ với minimap và phá cảm giác “canvas sạch” của ảnh nguồn; người dùng chưa chọn gì mà đã bị bốn mép chỉ tay đi khắp nơi thì không neo nào còn là neo. Ngược lại, gắn thẻ với Chủ đề đang chọn giữ đúng một câu hỏi duy nhất tại một thời điểm: “từ chỗ tôi đang đứng, còn đi tiếp được hướng nào?”.

- **Tiêu chí chấp nhận đo được:** e2e 360px — (1) không chọn Chủ đề nào, pan tới khi có nhánh ngoài khung: số thẻ mép = 0; (2) chọn Chủ đề có Chủ đề con ngoài khung bên phải: đúng 1 thẻ mép ở mép phải, không thẻ ở mép trái/trên/dưới không liên quan; (3) chọn Chủ đề mà cha nằm ngoài khung bên trái và con ngoài khung bên phải: đúng 2 thẻ (mỗi thẻ một hướng liên quan); (4) pan cho tới khi nhánh vào hết trong khung: thẻ biến mất (không hiện thẻ “hết” giả).
- **Điều kiện dừng:** nếu implementer thấy phải hiện cho nhánh không thuộc Chủ đề đang chọn thì mới đỡ mất hướng (vd Bản đồ mới mở chưa chọn gì) thì dừng, báo PO — đây là đổi quyết định (a), không tự mở rộng. Trường hợp “chưa chọn gì” đã có minimap + nút Về gốc/Vừa khung của dock làm neo, không cần thẻ mép.

### 8.2 (b) Bấm thẻ làm gì — pan một bước theo hướng tới nhánh đó, giữ nguyên độ phóng và Chủ đề đang chọn

**Quyết định: bấm thẻ mép = pan một bước theo hướng của thẻ** (một `step` = một phần có nghĩa của viewport, implementer chốt bằng token/hằng hiện có dùng cho pan của breadcrumb nếu có; ở lát này ghi rõ bước đó trong PR, không sáng chế hằng mới ngoài token). Pan **giữ nguyên độ phóng (zoom)**, **giữ nguyên Chủ đề đang chọn**, không đổi Mức chi tiết, không fit. Bấm lặp lại = đi tiếp từng bước cho tới khi nhánh vào khung thì thẻ tự biến mất theo §8.1(4). Nhấn giữ không làm gì thêm (không tăng tốc, không fit khi giữ lâu).

**Không fit toàn bộ nhánh.** Lý do: fit là hành động phá neo — nó thu nhỏ toàn bộ nhánh vừa hiện ra và đẩy Chủ đề đang chọn (neo lựa chọn, §2.2) ra ngoài hoặc thu nhỏ tới mức mất dấu, đổi cả độ phóng người dùng đang dùng tay; cảm giác premium của lát 5 (breadcrumb/minimap) dựa trên việc viewport thay đổi có thể dự đoán từng bước nhỏ. Pan một bước giữ nguyên cả ba neo (chọn, đường dẫn, độ phóng) và bỏ neo cũ theo từng bước có kiểm soát — người dùng luôn thấy đường nối dẫn mình đi, đúng cơ chế “đường nối đi ra ngoài khung” đã nêu ở §2.1. Việc “tới tận nơi” của nhánh dài do người dùng bấm lặp hoặc tự pan/zoom, không phải thẻ mép tự đưa đi xa. Fit vẫn ở nút “Vừa khung” của dock như hiện tại — thẻ mép không lặp hành động đó.

- **Tiêu chí chấp nhận đo được:** e2e 360px — chọn Chủ đề có con ngoài khung bên phải, bấm thẻ phải 1 lần: (1) tâm viewport dịch sang phải đúng một bước đã khai trong PR và **không đổi** tỉ lệ zoom (đassert `data-zoom`/tỉ lệ hiện có không đổi); (2) Chủ đề vẫn đang chọn (vòng neo §2.2 còn, floatbar còn neo theo nó nếu nó còn trong khung; nếu nó ra khỏi khung, xem §8.4); (3) bấm tiếp cho tới khi con vào khung: thẻ phải biến mất; (4) trên desktop thẻ mép cũng pan theo chiều ngang theo cùng quy tắc (không đổi hành vi theo breakpoint trừ vị trí đặt thẻ).
- **Điều kiện dừng:** nếu “một bước” theo hằng pan hiện có lớn tới mức Chủ đề đang chọn bị đẩy khỏi khung ngay ở lần bấm đầu (§8.4) thì dừng, báo PO chọn bước nhỏ hơn bằng token — không tự đổi sang fit và không tự thêm tuỳ chọn độ dài bước vào UI.

### 8.3 (c) Số thẻ tối đa và cách né minimap góc trên-phải + floatbar

**Quyết định:**

- **Tối đa 2 thẻ mép cùng lúc** — một cho mỗi hướng (mép) có liên quan theo §8.1, và trần cứng là 2 kể cả khi cả 4 mép đều có liên quan (vd Chủ đề chọn ở giữa, cha ngoài trái, con ngoài phải, nhánh ngang hàng…— hai hướng ưu tiên theo thứ tự dưới đây, các hướng còn lại không hiện thẻ mà vẫn tới được bằng pan tay/minimap). **Một thẻ mỗi mép, không một “thẻ tổng” gom nhiều hướng:** thẻ tổng (“còn nhánh ở lối khác ↗”) không cho biết hướng để pan theo §8.2 và phá tiêu chí §8.1(2). Thứ tự ưu tiên khi phải cắt xuống 2: (1) hướng tới Chủ đề cha/gốc (đường về neo gốc), (2) hướng tới Chủ đề con của Chủ đề đang chọn, (3) các hướng còn lại theo đường nối của chính Chủ đề đang chọn. Trong một mép, nếu nhiều nhánh cùng hướng đó thì vẫn đúng **một** thẻ cho mép đó (thẻ chỉ hướng, không liệt kê nhánh — xem điều kiện dừng).
- **Vị trí — né cả hai vùng cấm:** thẻ đặt ở **điểm giữa của mép** tương ứng (trái/giữa-phải, trên/giữa-ngang, dưới/giữa-ngang), trừ: (i) mép trên — thẻ đặt ở giữa-ngang nhưng **không** vào dải ngang của breadcrumb dưới header và **không** vào ô minimap góc trên-phải (lát 5): nếu điểm giữa mép trên bị breadcrumb chiếm thì thẻ trên chuyển xuống ngay dưới dải breadcrumb, vẫn giữa-ngang; (ii) mép phải — thẻ đặt giữa-dọc, và khi nó sẽ đè lên minimap góc trên-phải (hiếm vì minimap ở trên, thẻ ở giữa) thì dịch xuống dưới minimap theo nhịp `--space-*`; (iii) mọi mép — thẻ không đặt vào vùng floatbar của Chủ đề đang chọn: nếu điểm giữa mép rơi vào khung+biên của floatbar (lát 2) thì thẻ dịch dọc theo mép ra ngoài khung floatbar một nhịp `--space-md`, vẫn trên cùng mép đó. Thẻ ≥ `--control-min` cả hai chiều vùng chạm, chữ tình huống bằng token (`--text-control`/caption), mũi tên hướng + nhãn ngắn tối đa một dòng theo GLOSSARY (implementer dùng chuỗi sẵn có nếu có, không sáng chế từ mới ngoài GLOSSARY). Màu/xanh đậm của thẻ lấy từ `--accent`/`--edge`/token preset hiện có (§2.1), không hex mới.
- **Tiêu chí chấp nhận đo được:** e2e 360px và 390px — (1) dựng tình huống cả 4 mép có liên quan: số phần tử thẻ mép hiển thị ≤ 2 và đúng 2 hướng ưu tiên §8.3; (2) chụp audit B-mobile: bounding box của thẻ mép không giao với bounding box của minimap và của floatbar của Chủ đề đang chọn; (3) bấm được mọi thẻ ở 360px (bounding box không bị minimap/floatbar/breadcrumb phủ điểm giữa); (4) desktop: thẻ vẫn ≤ 2, không đè lên rail/icon góc nào đã có (kiểm bằng ảnh audit desktop).
- **Điều kiện dừng:** nếu ở 360px không còn điểm trên mép nào trống cho cả 2 thẻ mà không giao minimap/floatbar/breadcrumb thì dừng, báo PO (phương án xoay về đúng 1 thẻ ưu tiên cao nhất) — không tự thu thẻ xuống `< --control-min`, không tự đặt thẻ nổi giữa canvas.

### 8.4 (d) Mất neo theo dõi hiện tại khi bấm thẻ — chấp nhận có điều kiện, không mất âm thầm

**Quyết định: chấp nhận việc Chủ đề đang chọn có thể ra khỏi khung sau vài bước pan, nhưng không chấp nhận mất neo âm thầm.** Ba điều kiện đi kèm, thiếu một là chưa đạt lát 6:

1. **Neo chọn không bị xoá:** bấm thẻ không bỏ chọn Chủ đề (§8.2). Nếu sau khi pan Chủ đề đang chọn nằm ngoài khung, breadcrumb (lát 5) vẫn hiện đủ đường dẫn với segment cuối là Chủ đề đó, và vòng neo trong minimap (viewport rect) vẫn cho thấy Chủ đề đang ở đâu ngoài khung — người dùng còn neo đường dẫn để quay lại bằng một chạm breadcrumb, không phải mò lại từ đầu. Không có breadcrumb/minimap vì lát 5 chưa land thì lát 6 không merge trước lát 5.
2. **Floatbar tôn trọng lát 2:** khi Chủ đề đang chọn ra khỏi khung, floatbar ẩn (như quy tắc lát 2 khi không có node trong khung để neo) thay vì neo vào điểm ngoài màn hình hoặc trôi về vị trí cố định cũ; pan tiếp bằng thẻ vẫn làm được vì thẻ mép độc lập với floatbar (§8.3 đã né floatbar).
3. **Không nhảy cóc mất đường nối:** mỗi lần bấm chỉ pan một bước (§8.2) nên đường nối của Chủ đề đang chọn không “nhảy” qua khỏi khung mà không từng thấy nó rời — nếu một bước pan làm đường nối rời khung ở cả hai đầu cùng lúc (mất cả hướng về lẫn hướng tới) thì đó là dấu hiệu bước quá lớn, xử lý theo điều kiện dừng §8.2, không chấp nhận như hiện trạng cuối.

Lý do: hệ neo của đợt này (§2) được thiết kế lớp-che-lớp — mất neo chọn trực tiếp (vòng viền) nhưng còn neo đường dẫn (breadcrumb) + neo vị trí (minimap) thì người dùng không mất phương hướng, đúng than phiền gốc. Điều *không* chấp nhận là mất chọn + mất đường dẫn + mất vị trí cùng lúc, vì khi đó thẻ mép đã phá đúng thứ nó được sinh ra để neo.

- **Tiêu chí chấp nhận đo được:** e2e 360px — bấm thẻ liên tục cho tới khi Chủ đề đang chọn ngoài khung: (1) Chủ đề vẫn đang chọn (kiểm state/ARIA hiện có, breadcrumb segment cuối vẫn là Chủ đề đó); (2) floatbar không còn thấy; (3) bấm segment cha trên breadcrumb là về được Chủ đề (pan tới nó) trong một chạm; (4) reduced-motion: pan theo thẻ không có chuyển động trượt (tức thời) như §3.
- **Điều kiện dừng:** nếu phụ thuộc breadcrumb/minimap (lát 5) chưa có mặt trên branch đích thì dừng và merge lát 5 trước — không merge lát 6 ở trạng thái mất neo âm thầm rồi “bù sau”.

### 8.5 Câu hỏi còn mở cho người dùng (PO không tự chốt)

- **Q7 (chỉ một điểm) — Thẻ mép có nên hiện khi chưa chọn Chủ đề nào không?** Quyết định §8.1 chốt “không”, với lý do trên. PO đề xuất giữ “không”. Nếu người dùng muốn thẻ cả khi chưa chọn (để khám phá Bản đồ mới pan dở), đó là đổi (a) và phải chốt lại số thẻ tối đa/mép trống ở §8.3 trước khi implement — không làm chui trong lát 6. Chưa có câu trả lời thì giữ §8.1, không tự mở rộng.
- Ngoài Q7, lát 6 không còn điểm nào cần người dùng chốt trực tiếp trước khi implement: (a)–(d) ở trên là quyết định PO đủ để implementer không invent, kèm điều kiện dừng cho từng điểm.

### 8.6 Tiêu chí chấp nhận bổ sung riêng lát 6 (kế thừa §6, không thay thế)

1. Các tiêu chí (a)–(d) đo được ở §8.1–§8.4 ở 360px/390px và desktop (thẻ ≤ 2; không giao minimap/floatbar/breadcrumb; zoom và lựa chọn giữ nguyên sau một lần bấm; breadcrumb đưa về lại được Chủ đề đã pan ra ngoài khung).
2. Tương phản thẻ ở mọi preset đã chụp audit ≥ cổng ADR 0042 cho chữ phi nền (§6.5); không hex mới ngoài token/preset; `grep` hex trong component không phát sinh literal mới.
3. Chạy lại audit B-mobile 360px (selected + đã pan ra ngoài khung) và một ảnh desktop; lint/typecheck/unit/e2e xanh theo AGENTS.md trước PR lát 6; không sửa dữ liệu File bản đồ (thay đổi hiển thị thuần như §6.8).

## 9. Lát 7 — Độ sâu nền stage: quyết định chốt Q2 blur/gradient/highlight (bổ sung 2026-12-12, PO)

> Hình thức: **mục riêng trong ADR 0104 này, không lập ADR mới** — cùng lý do §7/§8: §9 chỉ chốt dòng “Lát 7” + Q2 đã có ở §3/§4/§5, không thay quyết định neo/CTA của §2–§8. Lưu ý thứ tự hợp nhất: tại thời điểm viết (origin/main `e5cdc16`), §8 (lát 6, commit `577ab37`) chưa có trên main — số §9 được dành trước để không va nhau khi §8 land; nếu §8 land trước thì §9 đứng ngay sau §8 như đánh số hiện tại. Nếu implementing phát hiện phải đổi hành vi đã chốt lát 1–6 thì dừng, lập ADR amending riêng trước khi sửa code.

### 9.1 Quyết định chung — KHÔNG dùng (a) backdrop blur cho dock/floatbar, (b) gradient nền stage, (c) blur highlight quanh vùng focus

| Ứng viên | Chốt | Thay bằng | Lý do ngắn |
|---|---|---|---|
| `backdrop-filter: blur()` sau dock/floatbar/minimap | **Không** | Nền đặc `--bg` + viền `--line` + bóng `--shadow-raised` (token đã có, `tokens.css:91`; dock/floatbar hiện đã dùng `--shadow` cùng giá trị) | Blur nền là chi phí vẽ lại theo từng khung khi canvas pan/zoom liên tục (vùng blur phải lấy mẫu lại cảnh sau lưng mỗi lần stage dịch chuyển) — đúng thao tác nặng nhất trên mobile yếu, còn lợi ích thị giác chỉ là “mềm” ở mép chrome. Độ sâu cần thiết tách chrome khỏi canvas đã có bằng bóng rời + viền, không cần mẫu nền sau lưng. |
| Gradient nền stage theo màu preset (sáng tâm/tối mép, v.v.) | **Không** | `--stage-bg` phẳng của preset (`tokens.css:143,153,163,173` — 10 preset ADR 0102) | Gradient đổi màu nền theo vị trí nên đổi tương phản cục bộ của chữ node ở mọi điểm (cổng ADR 0042 kiểm trên màu đặc, không kiểm trên gradient) và bắt buộc kiểm lại 10 preset × 3 breakpoint. Nó cũng không neo thêm được gì cho §2 (gốc/đường dẫn/lựa chọn/điều hướng đã có neo riêng) — chỉ trang trí nền. |
| Làm mờ (filter blur)/highlight hào quang quanh node đang chọn hoặc vùng ngoài focus | **Không** | Vòng `--focus` + `--shadow-node-selected` cho node chọn (lát 4, đã land) và opacity `--branch-dim:0.25` / `--branch-dim-ancestor:0.55` cho vùng ngoài đường dẫn (token đã có, `globals.css:100,120-121`) | “Ngoài focus mờ đi” đã đạt bằng opacity đặc của chính node (chi phí một thuộc tính, không phải mẫu/blur toàn cảnh); thêm blur lên node ngoài focus lại là chi phí theo từng node × mỗi khung pan, và mờ chữ của node ngoài focus làm chúng khó đọc thay vì chỉ “lùi lại” — người dùng lớn tuổi (đối tượng chính) cần chữ ngoài focus vẫn đọc được khi liếc qua. |

Ngoại lệ chức năng duy nhất giữ nguyên: `mask-image: linear-gradient(...)` đang dùng làm mép mờ có chủ đích cho dải dính của rail (`.km-rail.km-rail-can-down`, `globals.css:251`) — đây là mặt nạ cắt nội dung cuộn, không phải gradient trang trí nền stage và không áp cho canvas. Ngoại lệ này không mở rộng sang stage/node/chrome ở lát 7.

### 9.2 Độ sâu “premium” đạt bằng cách nào nếu không blur/gradient

Ba lớp đã có trong token, lát 7 chỉ việc dùng đúng mức đã chốt ở các lát trước, không thêm token mới:

1. **Chrome nổi trên canvas** — dock/floatbar/minimap/popover: nền đặc `--bg`, viền `0 0 0 1px var(--line)`, bóng `--shadow-raised` (đổi từ `--shadow` sang `--shadow-raised` nếu implementer thấy khác biệt giá trị ở theme tối — hai token hiện có giá trị riêng ở `tokens.css:56,81,91`, đây là việc đổi tham chiếu, không phải token mới).
2. **Canvas phẳng theo preset** — `--stage-bg` đặc từng preset; độ sâu trong canvas đến từ phân cấp node lát 4 (`--shadow-node` < `--shadow-node-selected`, bo góc theo Mức) chứ không từ nền.
3. **Vùng ngoài focus lùi bằng opacity** — `--branch-dim`/`--branch-dim-ancestor` như hiện tại; không một lớp phủ mờ toàn cảnh (scrim) nào thêm vào khi đang pan (floatbar tự mờ ở lát 2 là mờ chính nó, không mờ canvas).

### 9.3 Hiệu năng mobile yếu — nguyên tắc, không số liệu chưa đo

Quyết định “không blur/gradient” dựa trên bản chất chi phí (lấy mẫu + làm mờ lại vùng nền mỗi khung pan/zoom, áp lên toàn bộ canvas khi đổi nền) chứ **không** dựa trên con số fps cụ thể — PO không ghi số fps/ms nào trong mục này vì chưa có phép đo trên máy thật. Hệ quả thiết kế: lát 7 không thêm bất kỳ thao tác vẽ theo khung nào (không `backdrop-filter`, không `filter: blur`, không gradient vẽ lại theo preset); chi phí của phương án thay thế §9.2 là một lần vẽ tĩnh (nền đặc + bóng đã có). Nếu sau này có người đề xuất thử lại blur, §9.5 là đường duy nhất.

### 9.4 (Nếu thử lại sau này) Điều kiện bắt buộc cho mọi backdrop-filter — fallback và điều kiện tắt

Các điều kiện này **không áp dụng ở lát 7** (vì không dùng blur); ghi sẵn để quyết định sau không phải invent:

- Chỉ thử trên **một** bề mặt nhỏ (floatbar), không cả dock+minimap+stage; không áp lên vùng canvas có pan liên tục.
- Fallback bắt buộc khi trình duyệt/máy không hỗ trợ hoặc tắt blur: nền đặc `--bg` như §9.2(1) — tính năng không được thay đổi hình dạng/chữ khi blur tắt (`@supports not (backdrop-filter: …)`).
- Tự tắt khi: `prefers-reduced-motion` (đã là cổng của §6.7 cho chuyển động; mở rộng sang hiệu ứng thị giác), nhiệt/khi đang pan (stage có lớp dragging — như floatbar tự mờ lát 2), và khi người dùng bật tiết kiệm dữ liệu/năng lượng nếu app có tín hiệu đó.
- Mọi cặp chữ trên nền blur vẫn phải đạt cổng tương phản ADR 0042 tính trên nền đặc tương đương (không tính trên ảnh canvas sau lưng, vì canvas thay đổi liên tục).

### 9.5 Kế hoạch đo trước khi được phép đổi quyết định (thay cho mọi con số hiệu năng tự invent)

1. Spike riêng trên branch thử (không merge): bật blur cho floatbar ở 360px, đo bằng trace của trình duyệt trên một máy yếu thật hoặc mô phỏng CPU bị bóp (throttle 4×) — ghi rõ máy/mô hình đo trong PR spike.
2. Kịch bản đo cố định: pan tay liên tiếp 10 giây qua vùng có nhiều node + bấm thẻ mép + kéo thả một node; đo cùng kịch bản với nền đặc `--bg` (baseline §9.2) và với blur — hai lượt liên tiếp, lấy trung vị 3 lượt.
3. Chỉ số ghi và cổng qua: fps trung vị + khung dài nhất trong lúc pan, số long-task >50ms, và ảnh chụp 360px để PO duyệt độ mềm có thật sự đáng. Chưa có bộ ba số này thì giữ nguyên quyết định §9.1.
4. Điều kiện dừng của spike: nếu blur làm fps pan giảm rõ rệt so baseline trên cùng máy đo, hoặc PO nhìn ảnh 360px không thấy khác biệt đáng kể, spike đóng và §9.1 đứng nguyên — không hạ cổng để cho qua.

### 9.6 Tiêu chí chấp nhận đo được của lát 7 (kế thừa §6, không thay thế)

1. **Không có blur/gradient trang trí mới:** `grep` trong `src/app/globals.css` và component không phát sinh `backdrop-filter`, `filter: blur`, hay `linear-gradient` trên stage/node/chrome ngoài ngoại lệ mặt nạ rail đã nêu ở §9.1 (mặt nạ đó giữ nguyên, `globals.css:251`).
2. **Ảnh 360px/390px:** audit B-mobile mỗi lát như §6 — canvas phẳng theo preset, chrome nền đặc có bóng rời phân biệt được với node bằng mắt thường ở cả preset sáng nhất và tối; node đang chọn vẫn nổi bật nhất (vòng + bóng lát 4), vùng ngoài đường dẫn vẫn đọc được chữ (opacity `--branch-dim`, không mờ thêm).
3. **Tương phản giữ cổng ADR 0042:** `contrast.test.mjs` và token-parity xanh; không token màu mới, không hex literal mới ngoài `tokens.css` (kế thừa §6.5/§6.6).
4. **Không thêm chi phí theo khung:** lát 7 nếu chỉ đổi tham chiếu `--shadow`→`--shadow-raised` thì không đổi số phần tử/cấu trúc DOM; e2e pan hiện có xanh không cần ngưỡng fps mới (vì không có phép đo fps trong đợt này — xem §9.3).
5. **Điều kiện dừng:** nếu PO duyệt ảnh audit mà độ sâu phẳng bị đánh giá là “chưa đủ tách chrome khỏi canvas” thì dừng lại ở ảnh, báo PO — phương án tiếp theo là spike §9.5 có số đo, không tự thêm blur/gradient vào lát 7.

### 9.7 Câu hỏi còn mở

Không còn câu hỏi mở cần người dùng chốt cho lát 7: Q2 đã chốt “không” ở §9.1 kèm đường mở lại duy nhất là spike đo được §9.5. Nếu người dùng muốn thử blur thì đó là quyết định mới sau khi xem số đo spike cùng ảnh 360px tương ứng, không phải phần việc còn thiếu của lát này.
