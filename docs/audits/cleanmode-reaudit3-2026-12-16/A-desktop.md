# Re-audit 3 — A desktop 1440×900, Chế độ gọn (clean mode) sau #594–#597

- Ngày: 2026-12-16. Nhánh/worktree: `docs/reaudit3-desktop` @ origin/main `4b4edbd`.
- Đối tượng: <https://kwanmind.pages.dev/> trực tiếp (bản đã gồm các merge
  [PR #594](https://github.com/lyminhtanh/kwanmind/pull/594),
  [PR #595](https://github.com/lyminhtanh/kwanmind/pull/595),
  [PR #596](https://github.com/lyminhtanh/kwanmind/pull/596),
  [PR #597](https://github.com/lyminhtanh/kwanmind/pull/597)); mặc định khởi động
  là Chế độ gọn (Chế độ dễ đọc OFF), UI EN theo locale trình duyệt.
- Phương pháp: READ-ONLY, không sửa code, không chạy dev server. Công cụ browser
  của phiên lỗi vòng đời kết nối (`keepalive ping timeout`) qua 4 lần gọi nên
  ảnh chụp dùng Chromium headless qua Playwright của máy, viewport đúng
  1440×900, context tươi (`localStorage` trống) cho từng kịch bản. Các MCP server
  `@kirocrew-guide`, `@kirocrew-mate` khai báo nhưng không cấu hình trong phiên
  này — không dùng được, không ảnh hưởng kiểm chứng.
- Nguồn đối chiếu F1–F7:
  `/home/lmt/workplace/kwanmind-reaudit3-a/docs/audits/reaudit2-fix-a-2026-12-15/report.md`
  (thư mục `cleanmode-reaudit2-2026-12-15` được nêu trong brief không tồn tại trên
  main; bộ ba reaudit2-fix-a/b/c là hồ sơ thay thế). Phần desktop thuộc phạm vi
  task A là fix-a (F1–F7); fix-b (mobile) và fix-c (theme mobile / Tìm) ngoài scope.

## Điểm tổng: 8/10 — blocker: 0

Cả bảy mục F1–F7 của reaudit2 đều đóng đúng trên bản trực tiếp. Chrome Chế độ gọn
đúng thiết kế khoá: topbar không icon mây/khoá/lưu, không đường dẫn breadcrumb,
dock một hàng, minimap bị nén khi popover mở. Trừ điểm vì thẻ Welcome còn sống sót
trên một số bề mặt phủ (modal Chủ đề, Thư viện) và vài lệch cao nút nhỏ.
Không finding nào mức Cao/Trung bình.

## Đối chiếu F1–F7

### F1 (Cao trước đây) — ĐÓNG ✓

Lần tải đầu: onboarding đứng một mình, thẻ Welcome không có trong DOM
(`.km-welcome` = null khi đo). Trước đây hai lớp phủ nối tiếp nhau.

![F1: onboarding một mình lúc tải đầu, không thẻ Welcome](/home/lmt/workplace/kwanmind-reaudit3-a/docs/audits/cleanmode-reaudit3-2026-12-16/shots-A/01-first-load.png)

- Bằng chứng code: `/home/lmt/workplace/kwanmind-reaudit3-a/src/components/mindmap-studio.tsx:3459`
  — `showWelcome` có điều kiện `!obActive`.

### F2 (Cao trước đây) — ĐÓNG, kèm lưu ý thấp về chiều cao

Sau “Skip all”: thẻ Welcome rộng 312px (trước 408px), Neo góc phải-dưới
(x=1112…1424, mép phải cách 16px), không che các Chủ đề ở khung vừa. Tuy nhiên
thẻ cao 394px = 44% chiều cao 900px — phần rộng đã sửa, phần cao vẫn chiếm gần
nửa chiều dọc ở cột phải (xem N6).

![F2: thẻ Welcome 312px neo góc phải-dưới sau Skip all](/home/lmt/workplace/kwanmind-reaudit3-a/docs/audits/cleanmode-reaudit3-2026-12-16/shots-A/02-after-skip.png)

- Bằng chứng code: `/home/lmt/workplace/kwanmind-reaudit3-a/src/app/globals.css:362`
  — `.km-welcome` `max-width: min(92vw, calc(var(--space-xl) * 13))`,
  `max-height: calc(100dvh - var(--control-min) * 4)`.

### F3 (Trung bình trước đây) — ĐÓNG ✓

Khi menu ⋯ mở: Welcome biến mất khỏi DOM và minimap `display:none` (không còn
lớp phủ chồng nhau ở góc phải-trên).

![F3: menu ⋯ mở, Welcome và minimap đều ẩn](/home/lmt/workplace/kwanmind-reaudit3-a/docs/audits/cleanmode-reaudit3-2026-12-16/shots-A/03-more-menu.png)

- Bằng chứng code: `/home/lmt/workplace/kwanmind-reaudit3-a/src/components/mindmap-studio.tsx:3459`
  (`!morePage`) và `/home/lmt/workplace/kwanmind-reaudit3-a/src/app/globals.css:318`
  (`.km-main:has(.km-pop) .km-welcome` ẩn; minimap ẩn khi displaypop mở).

### F4 (Trung bình trước đây) — ĐÓNG ✓

Menu ⋯ ở Chế độ gọn trên desktop đủ hàng Trình bày (Present) đúng thứ tự khoá:
Chia sẻ (Share) · Xuất (Export) · Chế độ dễ đọc (Easy-to-read mode, pill Tắt/Off) ·
Trình bày (Present) · Chủ đề/giao diện (Theme) · Khoá sửa (Lock editing) ·
Mây (Cloud — No cloud file linked). Đo từng hàng: Share, Export, Present, Theme,
Lock editing, Cloud đều có mặt; hàng Chế độ dễ đọc cao 146px vì kèm mô tả một dòng.

![F4: menu ⋯ có hàng Trình bày (Present), đúng bộ hàng khoá Chế độ gọn](/home/lmt/workplace/kwanmind-reaudit3-a/docs/audits/cleanmode-reaudit3-2026-12-16/shots-A/03-more-menu.png)

- Bằng chứng code: các `data-testid` `more-share-direct`, `more-export`,
  `more-easy-read-off`, `more-present`, `more-clean-theme`, `more-clean-lock`,
  `more-clean-cloud` trong DOM trực tiếp; thứ tự và nhãn trong
  `/home/lmt/workplace/kwanmind-reaudit3-a/GLOSSARY.md:222` (mục Chế độ gọn).

### F5 (Trung bình trước đây) — ĐÓNG ✓ (phần header)

Nút Trình bày ở header đo đúng 48px (x=1217, y=3, h=48), ngang các nút anh em
(Thư viện/AI/Chủ đề đều 48px) — trước đây 44px. Lưu ý còn sót ở hàng menu ⋯ (N3).

![F5: nút Trình bày ở header cao 48px, bằng các nút bên cạnh](/home/lmt/workplace/kwanmind-reaudit3-a/docs/audits/cleanmode-reaudit3-2026-12-16/shots-A/01-first-load.png)

- Bằng chứng code: `/home/lmt/workplace/kwanmind-reaudit3-a/src/app/globals.css:442`
  — `.km-topright .km-presentbtn { min-height: var(--control-min) }`
  (token `--control-min: 48px` tại
  `/home/lmt/workplace/kwanmind-reaudit3-a/src/app/globals.css` qua tokens 48px);
  nút tại `/home/lmt/workplace/kwanmind-reaudit3-a/src/components/mindmap-studio.tsx:4100`.

### F6 (Thấp trước đây) — ĐÓNG ✓ (kèm vệt mỹ thuật N5)

Gợi ý minimap đo 1 dòng, cao 24px (trước đây 44px/2 dòng), cắt bằng dấu ba chấm
ở 180px. Minimap ở Chế độ gọn desktop hiện cố định góc phải-trên dưới header
(206×154 tại x=1218, y=80) và bị nén khi popover mở (F3); các Chủ đề không vẽ bên
dưới nó theo cơ chế exclusion rect.

![F6: gợi ý minimap một dòng 24px ở góc phải-trên](/home/lmt/workplace/kwanmind-reaudit3-a/docs/audits/cleanmode-reaudit3-2026-12-16/shots-A/01-first-load.png)

- Bằng chứng code: `/home/lmt/workplace/kwanmind-reaudit3-a/src/app/globals.css:819`
  — `.km-minimap-hint { white-space: nowrap; overflow: hidden; text-overflow: ellipsis }`;
  ép hiện minimap ở Chế độ gọn tại
  `/home/lmt/workplace/kwanmind-reaudit3-a/src/lib/layout-mode.ts:168`
  (`minimapForceVisible: clean && vw > 720`); exclusion rect tại
  `/home/lmt/workplace/kwanmind-reaudit3-a/src/components/mindmap-studio.tsx:4783`.

### F7 (Thấp trước đây) — ĐÓNG ✓

Đầu ngăn Thư viện đọc “Library — 1” (nhãn trước, số lượng sau dấu gạch dài),
đúng dạng đã sửa; panel nằm dưới topbar và đẩy canvas thay vì phủ topbar.

![F7: đầu Thư viện ghi “Library — 1”, panel dưới topbar](/home/lmt/workplace/kwanmind-reaudit3-a/docs/audits/cleanmode-reaudit3-2026-12-16/shots-A/04-library.png)

- Bằng chứng code: `/home/lmt/workplace/kwanmind-reaudit3-a/src/components/studio/LibraryPanel.tsx:677`
  — `{t.library} — {liveAll.length}`.

## Chrome Chế độ gọn — các bề mặt còn lại

- **Topbar**: Thư viện · tên Bản đồ (sửa tên, 44px) · Ngăn chi tiết (Side panel) ·
  Chủ đề (Theme) · Trợ lý (Assistant) · Trình bày (Present) · ⋯ (More options).
  Không icon mây/khoá, không chip lưu `[x]`, không breadcrumb — đúng khoá
  `/home/lmt/workplace/kwanmind-reaudit3-a/src/lib/layout-mode.ts:161`
  (`showSaveChip: !clean`, `showCloudAndLock: !clean`) và `:136`
  (`showBreadcrumb` có `!clean`). Nút Chế độ dễ đọc ở header bị ẩn trong Chế độ gọn
  (`display:none` trong DOM), lối bật nằm cố định trong menu ⋯ (F4).
- **Dock**: một hàng duy nhất ở giữa-dưới — Hoàn tác (Undo) · Làm lại (Redo) ·
  Thu nhỏ (Zoom out) · 58% · Phóng to (Zoom in) · Vừa khung (Fit) · Gốc (Root) ·
  Ẩn thanh (Hide toolbar); mọi nút ≥48px, nhãn chữ thấy ngay (không cần Chế độ dễ đọc).
- **FAB/Trợ lý**: trên desktop 1440px không có FAB nổi; Trợ lý chỉ hiện một lối ở
  header (`.km-guidefab` đo 0×0) — đúng nguyên tắc một lối Trợ lý duy nhất.
- **Floatbar khi chọn Chủ đề**: thanh hành động 690×56 nổi trên Chủ đề đang chọn
  (Thêm Chủ đề con · Sửa chữ · Chi tiết · Tập trung nhánh · Thêm Chủ đề ngang hàng ·
  Ô đánh dấu · Thu gọn · ⋯), nhãn đầy đủ, không tràn. Đuôi phải bị thẻ Welcome đè
  khi thẻ còn mở (N6).
- **Ngăn chi tiết**: mở bên phải 300×828 dưới topbar, Welcome tự ẩn (quy tắc
  `:has(.km-wrap.rail-open)`), các nhóm gọn gàng, nút đóng ghi chữ.
- **Modal Chủ đề**: 520×648 căn giữa màn hình (x=460…980, tâm 720), không tràn
  ngang, Esc đóng; các lựa chọn Gam màu/Bảng phong cách đủ và có dấu chọn rõ.
  Welcome vẫn nổi trên lớp mờ ở góc phải (N1).

![Ngăn chi tiết mở bên phải, Welcome tự ẩn](/home/lmt/workplace/kwanmind-reaudit3-a/docs/audits/cleanmode-reaudit3-2026-12-16/shots-A/07-detail-panel.png)

![Floatbar của Chủ đề đang chọn, nhãn đầy đủ](/home/lmt/workplace/kwanmind-reaudit3-a/docs/audits/cleanmode-reaudit3-2026-12-16/shots-A/06-selected-node.png)

## Finding còn lại (theo mức nghiêm trọng giảm dần)

### N1 — Thấp: thẻ Welcome vẫn nổi trên modal Chủ đề

Modal Chủ đề mở mà thẻ Welcome không mờ theo scrim, vẫn đọc rõ ở góc phải
(trên nền xám mờ) — đúng là vẫn bấm được nút của thẻ trong khi modal đang mở.

![N1: Welcome không bị modal Chủ đề che/khóa ở góc phải](/home/lmt/workplace/kwanmind-reaudit3-a/docs/audits/cleanmode-reaudit3-2026-12-16/shots-A/05-theme-modal.png)

- Bằng chứng: `/home/lmt/workplace/kwanmind-reaudit3-a/src/components/mindmap-studio.tsx:3459`
  — `showWelcome` chưa có `!themeModalOpen`; CSS ẩn Welcome chỉ liệt kê
  rail-open/popover tại `/home/lmt/workplace/kwanmind-reaudit3-a/src/app/globals.css:318`.
- Sửa gợi ý: thêm điều kiện ẩn Welcome khi modal Chủ đề mở (cùng mẫu `!morePage`).

### N2 — Thấp: Welcome còn hiện khi Thư viện mở, đè lên Chủ đề lá sau khi canvas dịch

Mở Thư viện, canvas căn lại và thẻ Welcome đè lên các Chủ đề lá phía phải
(vùng chữ bị khuất một phần) cho tới khi người dùng tự đóng thẻ.

![N2: Thư viện mở, Welcome đè lên Chủ đề lá bên phải](/home/lmt/workplace/kwanmind-reaudit3-a/docs/audits/cleanmode-reaudit3-2026-12-16/shots-A/04-library.png)

- Bằng chứng: cùng dòng `showWelcome` ở
  `/home/lmt/workplace/kwanmind-reaudit3-a/src/components/mindmap-studio.tsx:3459`
  — chưa có `!libOpen`.
- Sửa gợi ý: ẩn Welcome khi Thư viện mở (như khi Ngăn chi tiết mở).

### N3 — Thấp: hàng trong menu ⋯ cao 44px, dưới token 48px

Các hàng Share/Export/Present/Theme/Lock/Cloud đo đúng 44px; hàng Chế độ dễ đọc
146px (có mô tả). Trên desktop chuột thì dung được, nhưng lệch với
`--control-min: 48px` mà nút Trình bày ở header vừa được sửa lên 48px (F5) —
popover nằm trong topbar nên dính quy tắc topbar gọn 44px.

![N3: các hàng menu ⋯ cách nhau đều nhưng cao 44px](/home/lmt/workplace/kwanmind-reaudit3-a/docs/audits/cleanmode-reaudit3-2026-12-16/shots-A/03-more-menu.png)

- Bằng chứng: `/home/lmt/workplace/kwanmind-reaudit3-a/src/app/globals.css:1401`
  — `.km-top-clean button { min-height: 44px }` áp cho cả popover con của topbar;
  cộng quy tắc chuột mịn `/home/lmt/workplace/kwanmind-reaudit3-a/src/app/globals.css:302`.
- Sửa gợi ý: loại popover khỏi quy tắc 44px hoặc đặt `min-height: var(--control-min)`
  riêng cho hàng menu ⋯ ở Chế độ gọn.

### N4 — Thấp: nút ⋯ cao 54px, nhô hơn hàng nút header 48px

Nút More options đo y=0, h=54 trong khi các nút anh em y=3, h=48 — nhãn hai dòng
(“⋯” trên, “More options” dưới) làm nút cao hơn hẳn, phá nhịp hàng topbar.

![N4: nút ⋯ cao 54px nhô trên các nút header 48px](/home/lmt/workplace/kwanmind-reaudit3-a/docs/audits/cleanmode-reaudit3-2026-12-16/shots-A/01-first-load.png)

- Bằng chứng: `/home/lmt/workplace/kwanmind-reaudit3-a/src/app/globals.css:1048`
  — `.km-more-label { display: block; font-size: var(--text-easy) }` (nhãn khối hai dòng).
- Sửa gợi ý: ở bề rộng ≥720px đặt nhãn nút ⋯ cùng một dòng như các nút còn lại,
  hoặc cố định chiều cao nút theo `--control-min`.

### N5 — Thấp (mỹ thuật): chữ gợi ý minimap bị cắt giữa từ

Gợi ý hiện “Minimap: tap or drag to g…” — dấu ba chấm cắt đúng giữa từ “go there”
vì hộp bị giới hạn 180px; F6 đã đóng phần chiều cao nhưng chữ vẫn không đọc trọn.

![N5: gợi ý minimap bị cắt giữa từ bằng dấu ba chấm](/home/lmt/workplace/kwanmind-reaudit3-a/docs/audits/cleanmode-reaudit3-2026-12-16/shots-A/01-first-load.png)

- Bằng chứng: `/home/lmt/workplace/kwanmind-reaudit3-a/src/app/globals.css:819`
  (`max-width: 180px`) và
  `/home/lmt/workplace/kwanmind-reaudit3-a/src/components/mindmap-studio.tsx:1747`
  (minimapHintSeen thiếu thì cộng 180px vào bề rộng thẻ).
- Sửa gợi ý: nới lên ~210px hoặc rút gọn câu gợi ý cho vừa một dòng.

### N6 — Thấp: Welcome vẫn cao 394px, đè đuôi floatbar khi chọn Chủ đề

Thẻ Welcome cao 394px (44% viewport) tuy đã hẹp ngang: khi chọn một Chủ đề ở
giữa-phải, đuôi phải của floatbar (nút ⋯ “More”) bị thẻ che mất một phần. Bản đồ
hiện tại che vùng trống nên chưa thành blocker, nhưng Bản đồ rộng hơn sẽ đè Chủ đề.

![N6: floatbar bị Welcome che đuôi phải khi thẻ còn mở](/home/lmt/workplace/kwanmind-reaudit3-a/docs/audits/cleanmode-reaudit3-2026-12-16/shots-A/06-selected-node.png)

- Bằng chứng: đo trực tiếp 312×394; trần cao tại
  `/home/lmt/workplace/kwanmind-reaudit3-a/src/app/globals.css:362`
  (`max-height: calc(100dvh - var(--control-min) * 4)`) cho phép thẻ cao tới
  ~708px ở viewport 900px, chiều cao thật do nội dung quyết định.
- Sửa gợi ý: đặt trần thấp hơn cho desktop (vd. 30dvh như mobile) kèm cuộn nội bộ,
  hoặc tự ẩn Welcome khi một Chủ đề được chọn lần đầu.

## Thuật ngữ & vệ sinh báo cáo

- Từ khoá theo GLOSSARY: Bản đồ, Chủ đề, Thư viện, Ngăn chi tiết, Dàn ý,
  Chế độ gọn, Chế độ dễ đọc — không dùng từ đồng nghĩa tự chế trong nhãn UI.
- Không finding nào nhắc tên ứng dụng tham chiếu; không có blocker nào bị hạ cấp.

## Ảnh chụp

Thư mục `/home/lmt/workplace/kwanmind-reaudit3-a/docs/audits/cleanmode-reaudit3-2026-12-16/shots-A/`:

- `01-first-load.png` — tải đầu (onboarding một mình, minimap một dòng, topbar gọn).
- `02-after-skip.png` — sau Skip all (Welcome 312px góc phải-dưới).
- `03-more-menu.png` — menu ⋯ mở (Welcome/minimap ẩn, có hàng Trình bày).
- `04-library.png` — Thư viện “Library — 1”.
- `05-theme-modal.png` — modal Chủ đề căn giữa.
- `06-selected-node.png` — floatbar của Chủ đề đang chọn.
- `07-detail-panel.png` — Ngăn chi tiết bên phải.

## Giới hạn

- Chỉ desktop 1440×900, Chế độ gọn mặc định, UI EN (locale trình duyệt). Chưa kiểm
  UI VI trực tiếp; nhãn VI đối chiếu qua `strings.ts` và GLOSSARY.
- Chưa kiểm tương tác sâu (kéo Chủ đề dưới minimap, thu/phóng tới ngưỡng minimap ẩn).
- Ảnh chụp bằng Chromium headless của máy thay cho công cụ browser của phiên (lỗi
  kết nối vòng đời); trang và viewport là thật, không dùng dev server nội bộ.
