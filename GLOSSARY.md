# Kwanmind

This context describes mind maps that people draw and read in the app.

## Maps and topics

**Bản đồ khởi đầu**:
A starter mind map the learner picks from the gallery instead of beginning on a blank canvas. Applying one mints a fresh, ordinary Bản đồ; the mẫu itself is never edited in place.
_Avoid_: File mẫu tải về, template file

**Mẫu bản đồ**:
One bundled starter-map definition (a versioned node tree) in the gallery catalogue (ADR 0046). The index loads with the app; the body loads only when the learner picks it.
_Avoid_: Mẫu sẵn tải về

**Mẫu của tôi**:
Thư viện mẫu riêng trên máy (key `kwanmind.userTemplates.v1`, ADR 0091): lưu từ Bản đồ hiện tại, hiện ở mục "Mẫu của tôi" trong gallery Bản đồ khởi đầu, chỉ ở trên máy này (không đồng bộ mây). Áp mẫu tạo Bản đồ mới giữ text/Định nghĩa/Nhãn màu/Hình dạng/Biểu tượng/Liên kết ngoài và Liên kết chéo (remap id mới); Việc về chưa làm; bỏ Hạn, ảnh, file đính kèm, vị trí, collapsed. Tối đa 50 mẫu, mỗi mẫu 500 Chủ đề — vượt giới hạn báo rõ, không cắt âm thầm.
_Avoid_: Thư mục (mẫu không phải Bản đồ), File bản đồ

**Bản đồ thu nhỏ** / Minimap:
ADR 0094 read-only thumbnail overview of the whole Bản đồ: plain rects (no text/editing), shown only when the map is larger than the view, hidden ≤480px, in presentation, in Chế độ tập trung, while editing, and at overview zoom. Tap/drag pans; never changes zoom or the File bản đồ.
_Avoid_: bản đồ nhỏ để sửa, mini canvas

**Bản đồ**:
One mind map: a single Chủ đề gốc with every topic under it. A Bản đồ is an ordinary saved thing, like the Bản mẫu.
_Avoid_: Sơ đồ (for the whole thing), file

**Menu ngữ cảnh**:
Danh sách lệnh của một Chủ đề (canvas) hoặc một hàng Thư viện, mở bằng chuột phải / long-press / Shift+F10 tại đúng đối tượng đó. Trên canvas nó là cùng danh sách với floatbar ⋯ (ADR 0049), nhóm thành Chỉnh sửa / Hiển thị / Trình bày / Hành động nguy hiểm và hiện phím tắt ở mép phải theo cùng contract với command palette (ADR 0154); ở Thư viện nó là menu ⋯ sẵn có của hàng.
_Avoid_: Menu chuột phải (when the trigger is long-press or keyboard)

**Trang con trong ⋯**:
Hiển thị và Hẹn giờ • Nghe đọc • Nhắc hạn › là các trang con (ADR 0055, ADR 0061) trong cùng một popover ⋯ có trần chiều cao `min(100dvh-120px, 640px)` và cuộn nội bộ. Hàng lệnh bị tắt (Mở rộng/Thu gọn tất cả) hiện lý do ngay trên hàng bằng `aria-disabled` (vẫn focus được), không dùng `disabled` thuần.
Hiển thị là trang thứ hai trong cùng một popover ⋯ (ADR 0055), không phải popover riêng mở-chồng-lên. Mở ⋯ là trang danh sách; chạm “Hiển thị” chuyển trang trong cùng popover, nút ⋯ giữ trạng thái đang chọn; đầu trang Hiển thị có nút “← Quay lại — Xem thêm” (≥48px). Esc hoặc bấm scrim ở trang Hiển thị lùi về trang ⋯ (focus về hàng Hiển thị) thay vì đóng thẳng ra canvas; Esc/scrim ở trang ⋯ mới đóng hẳn.
_Avoid_: Popover Hiển thị riêng, mở trong mở

**Phạm vi áp dụng trong Hiển thị**:
Mỗi nhóm trong trang Hiển thị (⋯) hiện nhãn phạm vi ngay trên tiêu đề nhóm: “Áp cho Bản đồ này” (`scopeThisMap`, EN “Applies to this map”) chỉ cho Bố cục — `chooseMode` ghi layout vào entry Bản đồ trong Thư viện (`setLibraryEntryLayout`), nên mỗi Bản đồ giữ bố cục riêng; “Áp cho máy này” (`scopeThisDevice`, EN “Applies to this device”) cho Gam màu (`kwanmind.theme`), Bảng phong cách (`kwanmind.canvasStyles.v1`), Ngôn ngữ giao diện (`kwanmind.uiLang`) và Cỡ chữ (`kwanmind.textScale`) — đều lưu `localStorage` trên thiết bị, không đi theo File bản đồ/Bản đồ mở ở máy khác.
_Avoid_: Áp cho mọi Bản đồ (cho Bố cục), lưu theo Bản đồ (cho các tuỳ chọn máy)

**Xem màn hình** / **Làm với Bản đồ này** / **Lưu và xuất file**:
Ba tiêu đề nhóm nhỏ trong menu ⋯ (ADR 0055), theo thứ tự trên xuống. “Xem màn hình”: lệnh chỉ xem/di chuyển (Hiển thị, Tìm lệnh, Thư viện/Chế độ tập trung khi hẹp). “Làm với Bản đồ này”: lệnh tác động lên Bản đồ hiện tại/trạng thái xem (mở/thu gọn, Trình bày, Khóa sửa, Trợ giúp, rồi dòng chỉ đường `moreStudyHint` “Mở mục Học và tập trung trong Ngăn chi tiết” ở cuối nhóm — hàng loại (c) mở Ngăn chi tiết (teleport tới mục, không phải trang con nên không dấu ›/`aria-haspopup`), không phải toggle). “Lưu và xuất file” đặt cuối menu sau đường kẻ: Xuất PNG/PDF, File bản đồ, Chia sẻ (lối tắt mở thẳng tab Chia sẻ và xuất bản của panel File bản đồ, cùng handler tạo liên kết chỉ-đọc — không tạo đường riêng; ẩn ở Bản đồ chia sẻ chỉ-đọc như các mục file khác), Lưu lên mây (khi hẹp) — tách xuống cuối để người chỉ muốn xem không chạm nhầm. Mỗi mục trong ⋯ có biểu tượng HeaderIcon đúng nghĩa với nhãn.
_Avoid_: Thao tác khác (tên cũ), nhóm Xuất file ở đầu menu

**Phạm vi trình bày** (presentation scope, ADR 0087):
Phạm vi chọn lúc vào Trình bày: Cả Bản đồ (mặc định), Một Nhánh, hoặc Từ Chủ đề đang chọn. Không đổi giữa chừng; thanh trình bày hiện nhãn phạm vi.
_Avoid_: slide nhánh, chapter

**Nhánh tiếp theo** (next branch, ADR 0087):
Nút phím B trong thanh trình bày, nhảy tới Chủ đề đầu tiên của nhánh anh em tiếp theo. Ở nhánh anh em cuối nút hiện mờ kèm lý do "Đã ở nhánh cuối" (theo **Nút bị chặn** — `aria-disabled`, vẫn focus/bấm để đọc lý do) và phím B không làm gì; chỉ bấm Tiếp ở bước cuối mới kết thúc lượt trình bày, không mở rộng phạm vi.
_Avoid_: slide tiếp theo

**Học và tập trung** (Study & Focus):
Mục trong Ngăn chi tiết (ADR 0062) chứa 3 toggle bật package tùy chọn theo Chủ đề/Việc đang chọn: Hẹn giờ tập trung, Giọng đọc Chủ đề, Nhắc hạn Việc. 3 toggle không nằm trong menu ⋯ toàn cục (ADR 0062 amend ADR 0055 §4); trong ⋯ chỉ có biển chỉ đường tĩnh `moreStudyHint` cuối nhóm “Làm với Bản đồ này” trỏ tới mục này (ADR 0067).
_Avoid_: Pomodoro, Zen

**Gợi ý tại chỗ** (smart hint):
Một gợi ý ngắn hiện đúng lúc bên đối tượng cần, tự ẩn sau 6 giây, tối đa một gợi ý tại một thời điểm (ADR 0008, mở rộng ADR 0053 cho giữ lâu, chạm hai lần và tay kéo `⋮⋮`). Làm đúng hành động được gợi ý hoặc bấm `×` thì tắt vĩnh viễn trên máy; Trợ giúp có mục “Hiện lại gợi ý”.
_Avoid_: Hướng dẫn thường trực, tooltip quảng cáo

**Nút bị chặn**:
Lệnh tạm không dùng được vì đang khóa hoặc đang lọc, vẫn hiện mờ và bấm được để đọc lý do ngay tại nút (“<lệnh> — đang khóa, mở khóa để dùng” / “<lệnh> — tắt lọc để thêm/thụt Chủ đề”, ADR 0053).
_Avoid_: Nút xám chết, ẩn nút khi bị chặn

**Menu vùng trống canvas**:
Menu tối đa ba mục (Thêm Chủ đề con, Dán Chủ đề khi clipboard có Chủ đề hợp lệ, Vừa khung) mở bằng chuột phải / long-press trên nền trống của canvas (ADR 0050, paste theo ADR 0052). Thêm Chủ đề con và Dán Chủ đề đều đúng ngữ nghĩa: con của Chủ đề đang chọn (gốc nếu chưa chọn), tại điểm chạm ở chế độ tự do.
_Avoid_: Menu nền (dễ lẫn với menu đổi nền canvas)

**Sao chép / Dán Chủ đề**:
Copy takes a whole Nhánh (Chủ đề + descendants, all fields except id/parent/position) to the system clipboard as stamped plain JSON `{app:"kwanmind",kind:"topic-branch",v:1}` (ADR 0052), with an in-tab memory fallback. Paste mints fresh ids, recomputes Mức from the new parent, remaps internal Liên kết chéo, and renews attachment ids; Ảnh trong node / File đính kèm travel as refs only (ADR 0038) — on another device the blob is simply absent (notice shown, never an error). One paste = one Hoàn tác step. Ctrl/⌘+C/V only when not typing.
_Avoid_: Cut (no Ctrl+X in v1), clipboard node id reuse

**Thư viện**:
Every Bản đồ the person has made, listed in one place to reopen, rename or delete. The Bản mẫu lives there as an ordinary Bản đồ. Ở màn rộng ≥901px Thư viện là sidebar dưới topbar (top = `--km-top-h` đo từ DOM) đẩy canvas thay vì phủ topbar/canvas; màn hẹp vẫn phủ canvas nhưng không phủ topbar (ADR 0076). Tên Bản đồ tối đa 2 dòng kèm tooltip tên đầy đủ. Trên màn hẹp panel phủ 100% chiều ngang (dưới topbar), nút Thư viện trên header luôn hiện nhãn chữ ("Thư viện" ngắn ở ≤640px, đầy đủ khi rộng) không bao giờ bị cắt, nút đóng ghi "× Đóng" tách khỏi nút Thùng rác có chữ, lọc Nhãn màu gộp sau nút "Lọc", folder gập hiện tối đa 2 Bản đồ + nút "Xem thêm {n} Bản đồ" (ADR 0112).
_Avoid_: Danh sách bản đồ (when the place itself is meant)

**Thư mục**:
A flat, one-level folder in the Thư viện holding Bản đồ references; deleting
it returns its Bản đồ to the root and never deletes a Bản đồ.

**Chưa vào thư mục**:
The root group of Bản đồ that are in no Thư mục.

**Ngăn chi tiết**:
The side panel holding the selected topic's Định nghĩa first, then Mức and Hạn, with the Dàn ý jump list below. Display-only decoration sits in two named groups behind ≥48px disclosures (ADR 0063 amending ADR 0050/0051): **Kiểu hiện** (Biểu tượng, Hình dạng, Nhãn màu) and **Ảnh & liên kết** (Ảnh trong node, File đính kèm, Liên kết ngoài), each collapsed by default, remembered per device under `kwanmind.railGroups`; a collapsed group label names only its group and summarises what is already set in that group (`Đã có: …`) without auto-expanding, and opening a group shows one short reassurance line. The Mức hint lives behind an (i) tap beside the Mức label, not as an always-visible line. Mọi Chủ đề (kể cả Chủ đề thường/gốc) đều thấy cùng nhóm Hạn; Chủ đề thường hiện dòng phụ chú mốc trung tính (ADR 0096). The Dàn ý jump list is its own collapsed section at the panel bottom ("Dàn ý · {n} chủ đề con") and closes itself when the Định nghĩa field gains focus. On wide screens it docks beside the canvas, resizable by its edge, and can collapse; under 900px it becomes a two-stop bottom sheet, and the group expands inline inside the sheet.
_Avoid_: Cột phải, thanh bên

**Chủ đề gốc**:
A topic at the root of a Bản đồ (`parent === 0`); a Bản đồ holds one or more Chủ đề gốc, each heading its own tree (ADR 0068). The Sprout (Mầm) appears only on the first Chủ đề gốc, and as the logo of the Trợ lý vẽ bản đồ (Map guide assistant).
_Avoid_: Node gốc, nút gốc (outside the brand rules)

**Mầm**:
The Sprout mascot: a root dot branching into three leaf-rounds, drawn in
the mint accent, used as the app logo and on the Chủ đề gốc.
_Avoid_: Unicorn (retired mascot)

**Chủ đề**:
One idea in a Bản đồ: a short piece of text, an optional Định nghĩa, and the topics under it.
_Avoid_: Node (in Vietnamese UI text)

**Chủ đề con**:
A Chủ đề directly under a parent. Topics at the same parent are siblings.
_Avoid_: Node con

**Nhánh**:
A Chủ đề together with every Chủ đề con below it, at any depth.

**Đường biên nhánh**:
Đường bao suy từ bounds hiển thị của một Nhánh cấp 1 và các Chủ đề con đang hiển thị của nó, chỉ ở Bố cục tự động và Bố cục từ trên xuống khi bật; không lưu trong File bản đồ.
_Avoid_: Hull, vùng bao (trong văn xuôi tiếng Việt)

**Liên kết chéo**:
A dashed link between two topics that are not parent and child. A pair of topics may have many.
_Avoid_: Cross-link (in Vietnamese UI text)

**Liên kết ngoài**:
A URL (http/https only) attached to one Chủ đề, opened from its link chip,
the Ngăn chi tiết, or the Dàn ý. Stored as the optional field `u` in the
File bản đồ; an invalid or non-http(s) value is dropped and reported on
import.
_Avoid_: Liên kết chéo (the internal dashed link), hyperlink (in
Vietnamese UI text)

**Ảnh trong node**:
Một ảnh minh họa duy nhất đính kèm một Chủ đề, tải từ máy/camera, được copy
vào media store của thiết bị và tham chiếu trong File bản đồ bằng tên file
tương đối kèm hash + kích thước (field `im`, ADR 0038). Không bao giờ là
URL ngoài hay base64. OPML chỉ mang `imageRef` tuỳ chọn, không kèm file.
_Avoid_: ảnh đính kèm bằng link, base64 trong JSON

**Xem ảnh toàn màn hình**:
Bấm/tap vào **Ảnh trong node** (trên canvas hoặc trong Ngăn chi tiết) mở lớp xem ảnh toàn màn hình giữ tỉ lệ gốc: nút Đóng rõ ràng ≥44px, Esc đóng, bấm nền đóng. Trên canvas chỉ mở khi tap tại chỗ (≤10px), kéo trên ảnh vẫn kéo Chủ đề như cũ.

**File đính kèm**:
Tối đa 10 file (ảnh PNG/JPEG/WebP + PDF) trên một Chủ đề, tải từ máy, copy
nguyên bản vào media store của thiết bị và tham chiếu trong File bản đồ
bằng field tuỳ chọn `at` = {i,r,k,n,m,b,h,c?} (ADR 0042). Không bao giờ là
URL ngoài hay base64; blob không sync mây. OPML chỉ mang `attachmentRefs`
tuỳ chọn, không kèm file.
_Avoid_: tệp đính kèm bằng link, đính kèm base64

**Nhãn màu**:
A user-chosen classification colour on a Chủ đề in a Bản đồ (mint / blush /
lavender / horn / neutral), stored in the File bản đồ as the optional field
`col` — a semantic token, never hex — and rendered through the brand tokens
in `tokens.css` (ADR 0042). Distinct from Nhãn (`tags`) on a Bài.
_Avoid_: Nhãn (alone, for this concept), color tag, hex color

**Hình dạng**:
The outline of a Chủ đề on the Bản đồ — Bo góc (default), Chữ nhật or
Viên nang — at most one per Chủ đề, stored as the optional field `s` in
the File bản đồ; an unknown value is dropped and reported on import.
A Bảng phong cách preset's default Hình dạng applies the SAME shape and
corner radius at every level (root, branch and leaf alike) — decided
2026-12-15, superseding per-level preset shapes; a per-topic override
still wins.
_Avoid_: Shape (in Vietnamese UI text), node shape

**Bảng phong cách** (Stylesheet, ADR 0102, ADR 0106):
Đúng 16 preset dựng sẵn (ADR 0102, đếm được mở rộng bởi ADR 0107) — 10 preset gốc Trắng sáng/Bright white, Giấy ấm/Warm paper, Bầu trời/Sky blue, Rừng/Forest, Oải hương/Lavender, Đêm/Night, Than chì/Graphite, Ngọc đậm/Deep teal, Than lửa/Ember, Tương phản cao/High contrast, cộng 6 preset designer Gió đồng/Meadow wind, Đèn lồng đêm/Lantern night, Phòng đồ chơi/Toy room, Trụ sở/Headquarters, Hoàng hôn hoàng gia/Royal twilight, Mực tàu/Steamboat ink — mỗi preset khoá cứng 5 trục: sáng/tối của canvas (8 sáng + 8 tối), bảng màu, Hình dạng cho Chủ đề chưa chọn hình riêng (6/7, ADR 0110), style đường/viền, kiểu Bản đồ. Chọn trong popover Hiển thị với preview thu nhỏ vẽ từ dữ liệu của preset; không còn nút tạo/sửa/xoá hay style tự tạo. Lưu theo máy bằng id preset trong `kwanmind.canvasStyles.v1` — không vào File bản đồ. **Gam màu** điều khiển lớp vỏ app (Sáng/Tối/Hệ thống) còn Stylesheet điều khiển canvas (ADR 0106 sửa ADR 0102 mục 4): Theme tường minh đã lưu thì chrome theo Theme bất kể preset; Theme Hệ thống/chưa lưu thì chrome theo phía sáng/tối của preset đang chọn (preset sáng → chrome sáng, preset tối → chrome tối) kể cả khi preset đổi sau lần đầu và khi OS đổi (chrome giữ theo preset, không nhảy theo OS), và nhãn Hệ thống ghi phía chrome thật đang hiệu lực theo Bảng phong cách; khi Theme tường minh lệch phía với preset, section Bảng phong cách hiện một dòng gợi ý rằng Bảng phong cách chỉ đổi nền Bản đồ. Khác **Nhãn màu**. Cổng tương phản mở rộng ADR 0042: chữ ≥ 7:1 trên nền và trên Chủ đề mọi cấp, đường ≥ 3:1. Dữ liệu cũ (custom/gallery/sheet) được hạ xuống preset gần nhất theo màu nền (cùng họ sáng/tối rồi khoảng cách Euclidean RGB) và báo một lần.
_Avoid_: Theme màu nhánh, SimpleMind style (tên riêng của Kwanmind), Bộ sưu tập phong cách (khái niệm cũ trước ADR 0102)

**Bộ sưu tập phong cách** (legacy, trước ADR 0102):
Khái niệm cũ (12 palette `gallery:<id>`, ADR 0039) đã bị ADR 0102 thay bằng **Bảng phong cách** (10 preset, nay 16 theo ADR 0107); dữ liệu gallery cũ chỉ còn được đọc một lần để hạ xuống preset gần nhất khi mở bản mới.
_Avoid_: dùng cho tính năng hiện tại (chỉ còn trong migration)

**Biểu tượng**:
One of eight preset marks (star, flag, lightbulb, question, book, target,
heart, people) attached to a Chủ đề — at most one per Chủ đề, never on the
Chủ đề gốc. Stored as an optional field in the File bản đồ; an unknown id
is dropped and reported on import.
_Avoid_: Icon (in Vietnamese UI text)

**Nhãn màu**:
Một màu phân loại người dùng tự gắn cho một Chủ đề trong Bản đồ, lưu trong File dưới dạng mã màu ngữ nghĩa (`col`) và hiển thị qua token thương hiệu. Khác Nhãn của Bài.
_Avoid_: Nhãn (không kèm "màu" cho khái niệm này)

**Hình dạng**:
Hình bao ngoài một Chủ đề trên Bản đồ — Bo góc (mặc định), Chữ nhật hoặc Viên nang — tối đa một, lưu tuỳ chọn trong File bản đồ; giá trị lạ bị bỏ và báo khi nhập. Chủ đề chưa chọn hình riêng (`s` vắng/`shape: null`) hiển thị theo `defaultShape` của Bảng phong cách đang chọn (ADR 0110); chọn “Mặc định” trong ShapePicker = về trạng thái theo-preset đó.
_Avoid_: Shape (in Vietnamese UI text), node

## Reading a map

**Nhánh tập trung**:
The branch kept clear by branch focus (PO-BF, ADR 0040): one branch root plus all its descendants, while every other branch dims (ancestors on the path dim one step less). A session-only view state, never saved into the File bản đồ. Distinct from **chọn** (selection — one topic chosen to edit) and from **Chế độ tập trung** (focus mode — hiding the chrome); branch focus xem một nhánh, selection sửa một Chủ đề, focus mode ẩn khung giao diện.
_Avoid_: Zen mode, branch lock

**Mức sâu hiển thị** (UI label in Ngăn chi tiết; term **Mức**):
A topic's depth in a lesson: 1, 2 or 3. A topic is never below its parent's Mức. The rail label says "Mức sâu hiển thị" so it is not confused with the dock's view cap below.
_Avoid_: Cấp độ; bare "Mức" next to the dock control

**Nhảy tới Chủ đề**:
Jumping the Bản đồ camera/selection to a Chủ đề (e.g. the Dàn ý ⤢ Tới Bản đồ row button) first opens every collapsed Nhánh ancestor of the target — the target's own collapsed state is untouched — so the jump always lands on a visible topic (ADR 0084, amending ADR 0071). Search-result jumps behave the same way.
_Avoid_: teleporting to a hidden topic, silently selecting an invisible topic

**Chi tiết tối đa** (former name: Mức chi tiết):
How much of a Bản đồ the view shows: Gọn, Chi tiết or Đầy đủ. Renamed from "Mức chi tiết" so the two same-word controls at point of use read distinctly: rail "Mức sâu hiển thị" (a topic's own depth) vs dock "Chi tiết tối đa" (the view cap) (ADR 0078). In the Dàn ý it silently hides deeper topics, so when topics are hidden by the cap a small line counts them (“{n} Chủ đề đang bị ẩn bởi Chi tiết tối đa — mở rộng để xem”, ADR 0083) — in search, the count of matches the cap filtered out — with a button raising the cap one level in place. It hides topics by Mức, and at Gọn it also hides each topic's second-language line except on the selected Chủ đề; it changes nothing in the map. The dock keeps the "hides deeper topics, deletes nothing" reassurance in the tooltip (title) of the Gọn/Chi tiết/Đầy đủ control, not as a persistent footnote under it (audit A mục 6); the option names Gọn/Chi tiết/Đầy đủ stay locked, the control name itself was renamed by ADR 0078.

**Chế độ dễ đọc**:
An opt-in display mode, off by default, with larger touch targets and text,
text labels under icon buttons, and one language at a time on topics. It
changes presentation only. Toggled in one tap from the always-visible header
shortcut “Dễ đọc” with a word pill “Bật ✓/Tắt” (≥48px), or from the Hiển thị
page row carrying the same pill — both call the same handler and persisted
key (ADR 0066). The Hiển thị row shows a one-line description under the
toggle ("Chữ lớn hơn, nút to hơn, mỗi lúc một ngôn ngữ") so the state pill
alone is not the whole explanation; the header shortcut carries the same
description in its aria-label/title.
Screen leaf text floor is 14px with Easy Read off (16px ×
text-scale when on); PNG/PDF export keeps leaf at 12px on purpose.

**Chế độ gọn** (Clean mode):
The default face of the app when Chế độ dễ đọc is off: a lean layout for
people used to ordinary buttons, styled in Apple Design language —
different on desktop, tablet and phone, and only in this mode (grill
2026-12-15; the implementing PR carries the ADR). The header is leaner and always shows the full view
(Đầy đủ); there is no Dàn ý switch and no Gọn/Chi tiết/Đầy đủ control in
this mode, and search/export likewise show every level. Only the frame
around the canvas changes — topics, the map and map data are untouched.
The header carries no cloud/lock status icons (the two ✓ of the screenshot
grill 2026-12-15); lock and cloud status live as rows in the More menu
instead. The canvas breadcrumb path pill never shows in this mode.
The Library panel is trimmed to the map list, map search and New map;
the More (⋯) menu to everyday actions only: Share, one Export button
opening a dialog with the export choices inside, Dễ đọc, Trình bày
(Present), a Chủ đề (theme) button opening the theme picker modal
(reused from the onboarding wizard's theme step, remembered per
device), and the lock/cloud status rows. The minimap sits fixed at a top corner below the header (top-right by default, top-left when the right corner holds a topic; on narrow mobile only the right corner is used) and the map never draws topics under it — hidden only when no corner clears every visible topic.
The Dễ đọc toggle keeps one fixed place in the More menu in both
states (never moving with the state). The choice is remembered per
device, never inside the map file; onboarding offers one tap to choose
larger text instead. _Avoid_: "mode tắt", treating it as a theme.

**Mã trợ lý**:
The per-device assistant key generated on this device for the person's own
Worker; it lives only in local storage here and as the `APP_KEY` secret on
that Worker. _Avoid_: appKey, token (in Vietnamese UI text)

**Worker của bạn**:
The Cloudflare Worker a person deploys into their own account from the
shipped guide code, used only for Trả lời AI.

**Trả lời AI**:
An answer rewritten by the person's own Worker from bundled guide passages.
_Avoid_: Chat AI

**Đang khóa**:
The per-Bản đồ locked state on this device: touch and keys cannot edit the
Bản đồ while viewing, scrolling, zooming and selecting stay normal.
_Avoid_: readonly, chế độ chỉ đọc (in Vietnamese UI text)

**Quét chọn**:
Selecting several Chủ đề at once by dragging a frame over empty canvas
with the mouse while holding Shift/Ctrl/⌘ (canvas-habits fix amending
ADR 0034). A plain mouse drag on empty canvas pans, like touch's
one-finger pan; on touch a person selects several via the ⋯ "Chọn nhiều"
path instead. Dock/palette zoom keeps the view centre fixed, and each
Bản đồ remembers its own view centre + zoom on this device
(`kwanmind.view.v1:<mapId>`, never in the File bản đồ).
_Avoid_: lasso, rubber-band (in Vietnamese UI text)

**Hẹn giờ tập trung**:
The optional Focus timer package: a work/break countdown attached to the
Chủ đề selected when a session starts. Off by default until enabled by
the Hẹn giờ tập trung toggle in the Ngăn chi tiết study toggles (ADR 0101;
never in Setting/Cài đặt or the ⋯ menu as a toggle — ⋯ only carries the
static `moreStudyHint` signpost, ADR 0067); finishing work never ticks a
checkbox by itself.
_Avoid_: Pomodoro (in Vietnamese UI text)

**Phiên tập trung**:
One completed work stretch of the Hẹn giờ tập trung, counted per Chủ đề
on this device only. It is never written into the File bản đồ. The panel
shows, under the session count, one small line for the topic's most recent
session (“Lần học gần nhất: {date} — {minutes} phút” / “Last study session:
{date} — {minutes} min”, minutes summed over that topic's sessions),
hidden until the topic has a completed session.
_Avoid_: Pomodoro (in Vietnamese UI text)

**Giọng đọc Chủ đề**:
The optional read-aloud package (ADR 0047): the browser's system voice reads the selected Chủ đề's subtree in preorder from its Ngăn chi tiết speaker button. Lazy chunk, off by default; no voice picker, no stored audio. Đọc to can be paused/resumed and its speed set to 0.75x–1.5x (device setting, `kwanmind.tts.v1`); speed changes apply from the next sentence. On browsers where `speechSynthesis.paused` never becomes true, the pause button is hidden and Stop remains the fallback (ADR 0092).
_Avoid_: TTS trả phí, giọng đọc đám mây (in Vietnamese UI text)

**Chế độ trình bày**:
A read-only walk over a frozen snapshot of the Bản đồ, one Bước trình bày
at a time; it never edits the Bản đồ and restores the exact view on exit.
_Avoid_: Slideshow (in Vietnamese UI text)

**Bước trình bày**:
One step of the Chế độ trình bày walk: the Tổng quan first, then each
Chủ đề in preorder. The frozen list does not change while presenting.
_Avoid_: Slide (for a presentation step)

**Tổng quan**:
The opening Bước trình bày showing the whole visible Bản đồ as it was at
entry, before the walk narrows to individual Chủ đề.
_Avoid_: Trang bìa

**Ghi chú người trình bày**:
A Chủ đề's Định nghĩa shown only to the presenter during Chế độ trình bày;
it is presentation-only and never enters the Bản đồ or its File bản đồ. ADR 0154 puts it in a titled panel with a Close button and reserves stage space instead of obscuring Chủ đề.
_Avoid_: Phụ đề

**Chế độ tập trung**:
A view-only mode that hides the Top Bar and toolbars, leaving the canvas with a keyboard-accessible Show toolbar button; the dock opens only on request and the minimap stays hidden (ADR 0154). It changes nothing in the Bản đồ.
_Avoid_: Zen mode (in Vietnamese UI text)

**Định nghĩa**:
An explanation of a Chủ đề, written per language. A Chủ đề may have none.
_Avoid_: Mô tả

**Dòng chào lần đầu (first-open welcome line)**:
The one persistent line attached to the canvas on the very first open on a device (ADR 0049): it says the open Bản đồ is the Bản mẫu they may freely edit and Hoàn tác, how to start editing/adding, and carries the word buttons "Vẽ bản đồ đầu tiên" (opens the Trợ lý first-map flow) and — only when templates are really in the build — "Bắt đầu từ mẫu"; it never auto-hides, suppresses smart hints while visible, and is remembered only on the device (`kwanmind.welcome.v1`). _Avoid_: modal chào mừng, tour hướng dẫn, banner quảng cáo

**Dàn ý**:
A Bản đồ read as a nested list instead of a drawing, with checkboxes where topics have them. Since ADR 0048 it is also editable inline: tap/click selects (syncing the canvas selection), double-click/F2/second tap edits, Enter adds a sibling row, Tab/Shift+Tab indent/outdent, and the ⋮⋮ grip reorders. When a row is focused but not being edited, ArrowDown/ArrowUp move selection+focus to the next/previous row that is actually displayed (filtered-out or cap-hidden rows are skipped), stopping at the first/last row without wrapping (ADR 0094); this holds in normal, only-unfinished and search-result lists alike. Editing keys are unified with the Map by ADR 0072 (Esc cancels the draft keeping previous text on both surfaces, Ctrl/⌘+Enter or blur commits, Tab/Shift+Tab indent/outdent the edited topic, Alt+Enter splits at the cursor on both surfaces, and filtered-Outline Enter commits and finishes as the one named exception); Shortcuts and Guide wording is generated from / checked against the single key-contract table. Since ADR 0061 (amending ADR 0049) the selected/editing row shows full visible action labels (`⤢ Tới Bản đồ`, `＋ Thêm Chủ đề con`, `＋ Thêm dòng ngang hàng`, `↪ Thụt cấp`, `↩ Lùi cấp`, `↑ Chuyển lên`/`↓ Chuyển xuống`, grip `⋮⋮ Kéo để chuyển thứ tự`; full `title`/`aria-label` kept), wrapping to a second line inside the row when narrow instead of shrinking or clipping, and in search or only-unfinished mode rename is allowed but structural ops (add/indent/drag) stay off with a banner saying so. _Avoid_: Outline (in Vietnamese UI text)

**Việc**:
A Chủ đề whose checkbox exists — the thing the person ticks when done. Unfinished = unticked. _Avoid_: Task/Todo item (confuses Việc with Bài)

**Việc chưa xong**:
A Chủ đề whose checkbox exists and is unticked. The Dàn ý can show only these, with the path to them; with a Hạn it sorts overdue first, then Hôm nay, then upcoming.

**Hạn**:
The local calendar day (`YYYY-MM-DD`, File field `due`, ADR 0045/0096) the person sets in the Ngăn chi tiết — by one-tap quick pick (Hôm nay / Ngày mai / +7 ngày / Cuối tuần, ADR 0052) or the native date input below it. On a Việc it is its deadline; on a plain Chủ đề it is a neutral milestone date (no "Quá hạn", no tick-to-clear). Absent = no date. _Avoid_: Deadline (implies an absolute moment), ngày hết hạn

**Việc lặp**:
A Việc with a recurrence (`rpt` = daily/weekly/monthly, File field beside `due`, ADR 0095): ticking it done rolls its Hạn to the next period and unticks it in the same undo step — no new Chủ đề is spawned. Only meaningful with a Hạn, and only on a Việc.
_Avoid_: Việc định kỳ (in UI text — use "lặp"), recurring task spawn/copy

**Quá hạn**:
A Việc unticked whose Hạn is before local today, shown with icon+text (never colour alone, with the day count); Việc-only — a plain Chủ đề past its milestone date shows only the neutral "Mốc" badge (ADR 0096), never Quá hạn. Due today is the separate state "Hôm nay", not yet overdue. _Avoid_: Overdue standing alone without the day count

**Tiến độ**:
The share of done checkbox children under a Chủ đề. It appears only when at least two children have checkboxes.
_Avoid_: Phần trăm hoàn thành (for anything else)

## Arranging a map

**Hàng Bố cục trong ⋯** (ADR 0060, amend 0064): hàng cùng dòng trong nhóm Xem màn hình của ⋯ — nhãn "Bố cục" trái đậm, giá trị bố cục hiện tại căn phải màu muted, một `›` ở mép phải (tên truy cập đầy đủ "Bố cục: {giá trị}") — mở trang Hiển thị để chọn Bố cục. Bố cục không còn là nút trên header desktop.

**Bố cục tự động**:
The app places every Chủ đề by its Nhánh. Dragging a topic onto another makes it a Chủ đề con there.
_Avoid_: Auto layout (in Vietnamese prose)

**Bố cục tự do**:
Each Chủ đề stays where the person put it. Dragging moves it anywhere; dropping it on another topic re-parents it.
_Avoid_: Free-form (in Vietnamese prose)

**Bố cục từ trên xuống**:
Bố cục tự động dạng chuyển vị: Chủ đề gốc ở trên cùng, mỗi cấp là một hàng bên dưới, các Nhánh xếp trái sang phải.
_Avoid_: Top-down (in Vietnamese prose)

**Bố cục tỏa tròn**:
Bố cục tự động dạng tỏa tròn: Chủ đề gốc ở tâm, mỗi Nhánh chiếm một cung tỉ lệ theo số lá nhìn thấy, bắt đầu từ đỉnh quét theo chiều kim đồng hồ; chữ luôn nằm ngang. Va chạm xuyên cung ở vòng sâu là giới hạn đã biết của v1 (ADR 0035).
_Avoid_: Radial (in Vietnamese prose)

**Bố cục cân bằng trái–phải**:
Bố cục tự động dạng cân bằng: Chủ đề gốc ở giữa, các Nhánh con của Chủ đề gốc chia thành một tiền tố liên tục đi sang trái và phần còn lại sang phải sao cho chênh chiều cao hai bên là nhỏ nhất (đo bằng chiều cao cây con), giữ nguyên thứ tự đọc.
_Avoid_: Balanced, cân bằng hai phía (in Vietnamese prose)

## Files and languages

**File bản đồ**:
The JSON form of a Bản đồ, used to import and export. It holds every language the map has.
_Avoid_: File JSON (when the map format is meant)

**Ngôn ngữ chính**:
The first language of a File bản đồ. Missing translations are filled from it on export.

**Panel File bản đồ**:
The import/export panel (`JsonPanel`, ADR 0064) as four flow cards in working order: "File và dán JSON" (import, primary export downloads the File bản đồ as `{Bản đồ}.json` to the device, secondary "Xuất ra ô" puts the same JSON in the collapsed manual-paste box for hand-copying, file picker, and the muted guarded sample reset at its foot) → "Đồng bộ mây" → "Trao đổi định dạng (OPML)" → "Chia sẻ và xuất bản" (each share action carries only its own one-line privacy warning). EN: "File & paste JSON" / "Cloud sync" / "Exchange format (OPML)" / "Share & Publish". When a cloud file is linked, the card shows an explicit emphasised status line "Đang liên kết: {file} · Đã lưu lên mây" / "Linked: {file} · Saved to cloud" (dirty state kept in the same line); no last-saved time is promised until a savedAt timestamp exists.
_Avoid_: một khối phẳng, wall of text, ô dán luôn mở

**Bản mẫu**:
The built-in Bản đồ a newcomer opens first. It is an ordinary Bản đồ, and resetting brings it back.
_Avoid_: Bản demo, dữ liệu mẫu

**Tài khoản Google**:
The person's Google account, named only next to a Drive action. Shown by
its email address when signed in on this device.
_Avoid_: Tài khoản Gmail (in app prose)

**Thư mục Kwanmind trên Drive**:
The visible `Kwanmind/` folder this app creates in the person's own Google
Drive; each linked Bản đồ keeps one file there, named once at link time.
_Avoid_: Thư mục đồng bộ (it is not a sync folder; saving stays manual)

**Liên kết chỉ-đọc**:
A Bản đồ shared as `#map=` + base64url(deflate(JSON)) in the URL fragment (ADR 0037): text, positions and Liên kết chéo only — never Tiến độ or voice. Anyone with the link can read it; it cannot be revoked (no server). Since ADR 0093 a link may carry an optional in-payload `exp` (1/7/30 days, sender-chosen at creation; default never) that the receiving app honours — past it the app shows "Liên kết đã hết hạn" instead of the map; links without `exp` (sent before) never expire. Expiry is app-honoured, not server revocation, and can be bypassed by a modified client (ADR 0093 Decision 2). Opening it lands the recipient in Present mode over the decoded map (ADR 0122, amending ADR 0037/0093); exiting Present returns to the read-only view where explicit "Lưu bản vào Thư viện" is the only way a copy is created. Auto-present fires once per page load — exit is not overridden, but a reload with `#map=` still in the URL re-enters Present. Expired links show "Liên kết đã hết hạn" instead and never enter Present. A link also carries its creation time (`createdAt`, provenance only, no sender identity) shown to the recipient. Links created on a device are listed on that device only (ADR 0093 Decision 3: title, created date, expiry when set, the link) so the sender can re-copy them; removing an entry only tidies that device's list, never invalidates copies already sent, and the list never records who opened a link.

**Trang chia sẻ chỉ-đọc (self-contained share page)**
Một file `.html` tự chứa xuất từ Bản đồ (ADR 0043, gói lazy `share-view`): chỉ chữ, định nghĩa, cây Chủ đề và Liên kết chéo trong một trang tĩnh không script, mở được không cần Kwanmind. Người nhận chỉ xem, không sửa; dùng khi liên kết `#map=` quá dài. Không nhầm với cùng xem trực tiếp (live collaboration) — phần đó chờ Worker của người dùng, chưa có.
_Avoid_: Link chia sẻ công khai (implies a server holds it), thu hồi phía máy chủ (expiry is app-honoured only)

**Trang xuất bản tĩnh (published page)**
Một file `.html` tự chứa xuất từ một Bản đồ (ADR 0044, gói lazy `feature-publish-web`, tải khi mở Publish): trang đầy đủ tương tác — hiện Định nghĩa, ô kiểm tra chỉ trong phiên, nghe phát âm bằng `speechSynthesis` của trình duyệt, ảnh nhúng base64 khi có — mở offline và đăng lên host tĩnh bất kỳ. Khác **Trang chia sẻ chỉ-đọc** (ADR 0043): bản tối giản không script, chỉ để xem/xem thay cho liên kết quá dài. Không gồm Tiến độ, khoá, cấu hình mây; không tự đẩy lên repo nào.
_Avoid_: Trang web của ứng dụng (published page là file đứng riêng, không phải route), link công khai (no server holds it)

**AI ngoài (external AI)**:
Một nền tảng AI do người dùng tự chọn (chat/agent ngoài Kwanmind) tạo Bản đồ từ PDF/URL/ghi chú qua bộ `SKILL.md` + prompt dán chat (ADR 0067, `public/prompts/`): đầu ra đúng một khối JSON `MindmapFile`, import bằng dán/chọn file → xem trước → lưu vào Thư viện. Nội dung dán cho AI ngoài nằm trên máy chủ của nền tảng đó; Kwanmind không thấy, không giữ, không gửi gì đi. `#map=` không phải đầu ra của AI ngoài.
_Avoid_: AI tích hợp (guide Worker ADR 0017 chỉ trả lời cách dùng app), đồng bộ mây

**Lịch sử thay đổi**:
Các Bước thay đổi của một Bản đồ trên máy này, xem và khôi phục được; không nằm trong File bản đồ (ADR 0041). UI dùng “lần sửa” thay “bước” trong câu phụ chú/nút/toast; “Bước thay đổi” giữ nguyên làm term nội bộ/glossary.
_Avoid_: History, log

**Bước thay đổi**:
Một mốc Bản đồ hoàn chỉnh sau một lần sửa, đúng bằng một bước Hoàn tác.
_Avoid_: snapshot (trong UI tiếng Việt)

**Nhãn nút (CTA label)**:
Chữ ngắn hiển thị mặc định dưới/kề icon của nút header, dock và floatbar — thấy được ngay trên cảm ứng, không phải bật Chế độ dễ đọc (Easy Read) mới thấy (ADR 0044).
_Avoid_: tooltip/hover mới hiện, nhãn dễ đọc-only

**CTA label**:
The short visible text under/beside an icon button in the header, dock or floatbar, shown by default (ADR 0044); Easy Read only magnifies, it does not gate the label.
_Avoid_: hover-only title as the label

**Thùng rác**:
Chỗ giữ tạm Bản đồ đã Xóa trong Thư viện trên máy này 30 ngày (ADR 0053); còn Khôi phục hoặc Xóa hẳn được. Entry mang `trashedAt` trong cùng `LibraryState`, ẩn khỏi danh sách thường.
_Avoid_: Xóa hẳn (mức nguy hiểm khác), thùng rác đồng bộ mây

**Khôi phục**:
Đưa Bản đồ từ Thùng rác về Thư viện, giữ nguyên định danh, thư mục cũ nếu còn, liên kết mây và Lịch sử thay đổi (ADR 0053). Không tự mở Bản đồ.
_Avoid_: Hoàn tác (chỉ dùng cho toast ngay sau khi Xóa / undo trong phiên)

**Xóa hẳn**:
Xóa vĩnh viễn Bản đồ đã ở Thùng rác: bỏ entry, xóa Lịch sử thay đổi trên máy và liên kết mây; file trên mây thật không bao giờ bị app xóa (ADR 0012, 0053).
_Avoid_: Xóa (bare; the Library button now reads “Xóa (vào Thùng rác)” so soft-delete never reads as permanent)

**Mỗi nút lưu/xuất một dòng hệ quả**: cloud-save buttons (Lưu lên mây vs Lưu vào Google Drive của tôi), read-only HTML export and static publish each carry a one-line consequence note directly under the button; the read-only page carries the same privacy warning as publish (sharePagePrivacy) (ADR 0078).

**Trash** (EN):
The on-device holding area for deleted maps for 30 days (ADR 0053), with Restore or Delete forever.
_Avoid_: Delete (plain Delete now means move to Trash)

**Restore** (EN):
Bringing a trashed map back to the library with its id, folder and cloud link intact (ADR 0053).
_Avoid_: Undo (session undo / the toast action name)

**Delete forever** (EN):
Permanently removing a trashed map: entry, on-device history key and cloud link go; the real cloud file is never deleted by the app (ADR 0012, 0053).
_Avoid_: Delete (reserved for move-to-Trash)

**Lối vào hẹp (narrow header)**:
Ở ≤480px Thư viện và ⋯ Thêm luôn hiện trên header kèm nhãn chữ (≥48px); Trợ lý vào bằng FAB neo trên dock 2 hàng; trạng thái Khoá hiện chip chữ ngắn, Cloud cần chú ý hiện chấm — chữ đầy đủ nằm trong menu ⋯ (ADR 0058, amend ADR 0048).
_Avoid_: ẩn hẳn Thư viện/Trợ lý khi hẹp, mất dấu trạng thái Khoá/Cloud

**Narrow header entry**:
At ≤480px Thư viện and ⋯ Thêm always show on the header with text labels (≥48px); Trợ lý is entered via the FAB anchored above the two-row dock; lock state shows as a short text chip and cloud attention as a dot — full wording lives in the ⋯ menu (ADR 0058, amends ADR 0048).
_Avoid_: hiding Thư viện/Trợ lý entirely when narrow, dropping lock/cloud status signals

**Vai trò node (Root / Branch / Leaf)**:
Root là Chủ đề gốc (`parent === 0`, có thể nhiều gốc — ADR 0068); Branch là con trực tiếp của một Root; Leaf là mọi node còn lại — suy từ vị trí cây, không từ trường level bài học. Leaf chữ nhỏ hơn một bậc (sàn easy-read 16px), hull mặc định tắt (ADR 0061).
_Avoid_: gọi node theo level 1/2/3 là Branch/Leaf

**Node role (Root / Branch / Leaf)**:
Root is a root topic (`parent === 0`; a Bản đồ may have several — ADR 0068); Branch is a direct child of a Root; Leaf is every other node — derived from tree position, not the lesson level field. Leaf primary text is one step smaller (easy-read floor 16px) and branch hulls default off (ADR 0061).
_Avoid_: calling level 1/2/3 nodes Branch/Leaf

**Công cụ AI trên trình duyệt (WebMCP)** / **Browser AI tools (WebMCP)**:
Ba tool in-browser (ADR 0050, lát v1) một agent AI của trình duyệt gọi trên Bản đồ đang mở khi người dùng bật toggle trong mục Học và tập trung (mặc định tắt, lưu máy `kwanmind.webmcp.v1`): đọc cây (`get_mindmap_context`, trần 300 node), đổi cách xem (`focus_and_view_map`, không Undo), và thêm/sửa Chủ đề (`upsert_topics`, tối đa 20/lần, đúng một `commit()` = một Hoàn tác). Không có WebMCP thì im lặng như cũ; Trợ lý trong app không tự gọi các tool này.
_Avoid_: API cho AI ngoài ghi thẳng vào File bản đồ
