# Changelog

Mọi thay đổi đáng chú ý của Kwanmind được ghi lại ở đây, theo định dạng
[Keep a Changelog](https://keepachangelog.com/) và
[Semantic Versioning](https://semver.org/).

## [Unreleased] — Chưa phát hành

## [1.4.1] — 2026-12-14

### Tính năng mới và thay đổi đáng chú ý

- **Mặt mobile PO-M3/M4/M5 + trần 640px (ADR 0129, #532)** — sub-page Hiển thị
  trần 640px, khoá bề mặt ⋯ ở 360px theo phiên PO mobile.
- **Nút ô sửa >=48px, chữ Đã lưu mobile, thẻ Welcome vừa 360px (#534)** — editor
  actions giữ trong node ở 48px thật, nhãn bằng chữ, floatbar một hàng.
- **Segmented EN|VI trong Ngăn chi tiết (#530)** — luôn chọn được ngôn ngữ định
  nghĩa EN/VI trên bản đồ đơn ngôn ngữ, kèm regression e2e breadcrumb.
- **Phím Dàn ý + Jump to Map focus an toàn (#531)** — click hàng Dàn ý focus hàng
  cho Enter/F2/mũi tên; Jump tập trung node đích mà không cướp focus từ editor đang mở.
- **Kéo-thả cảm ứng + dẫn hướng bàn phím (#533)** — hold+slide reparent bằng chạm
  và điều hướng cây bằng bàn phím (QA A7/A5/A8), cùng các sửa test tương ứng.

## [1.4.0] — 2026-12-13

### Tính năng mới và thay đổi đáng chú ý

- **6 Bảng phong cách vẽ đúng mẫu thiết kế (ADR 0122, 0124–0128, 0123)** —
  Meadow (gió cỏ), Toy room, Lantern night, Royal twilight, Headquarters và
  Steamboat nay vẽ spec-exact theo mẫu duyệt: hình học nhánh, nhãn cấp 1,
  bead, tup, độ thuôn và rung mực đúng từng mẫu, ở cả Bản đồ, Dàn ý và Trình bày.
- **Nền schema preset một nguồn (ADR 0118, 0121)** — hình vẽ preset dựa trên
  schema chung và danh sách tone preset suy ra từ định nghĩa preset; Trình bày
  (Present) dùng đúng tone canvas của preset đang chọn khi toàn màn hình.
- **Subtitle bọc tối đa 2 dòng (ADR 0119)** — phụ đề Chủ đề trong 6 preset
  designer bọc xuống dòng thứ hai thay vì bị cắt một dòng.
- **Mặc định mở app đều ở Bản đồ, đủ cấp (ADR qua #511/#527)** — mọi cỡ màn hình
  đều mở ở chế độ Bản đồ với mức chi tiết Đầy đủ; dialog Thay đổi gần đây không
  còn tự hiện khi mở app mà mở tay trong Cài đặt (#524).
- **PWA lấy bản mới khi quay lại app (ADR 0120)** — quay lại tab/app sẽ nhận bản
  dựng mới nhất mà không mất thay đổi đang sửa (#497).
- **Mặt mobile tối giản (ADR 0123, PO-M2/M7)** — dock gọn, ngăn chi tiết không bị
  dock che, ẩn breadcrumb trên màn hình rất hẹp, thẻ chào onboarding vừa khung
  nhìn (#513, #525, #528).
- **Chia sẻ người nhận chỉ đọc / mở bản sao** — link chia sẻ mở ở chế độ xem
  chỉ đọc trên mobile, người nhận mở bản sao chỉnh sửa được, link vừa tạo hiện
  rõ và có xác nhận trước khi xoá (#503–#509, #512, #518, #521).
- **Thêm lối tắt Chia sẻ trong menu Xem thêm (#526)** và các icon Xem thêm có
  nhãn ý nghĩa; bỏ chip hướng dẫn bản mẫu, xác nhận trước khi kéo-thả đổi cha
  của Chủ đề (#515).

### Sửa lỗi và cải thiện

- Sửa Dàn ý, thanh trên, dock theo audit (#492–#494, #500): trạng thái đã lưu rõ,
  Undo/Redo tắt thật, khôi phục Undo khi tải lại, bước zoom ×1.2.
- Sửa mobile: chạm đúp vào Chủ đề để sửa, xác nhận trước khi xoá Chủ đề, Thư viện
  đóng khi tạo/xong, ngăn chi tiết hiện khi mở tường minh từ Dàn ý (#501, #502, #510).
- Sửa hướng dẫn Trình bày: chỉ tính nhánh người dùng nhập, đếm bước Trình bày
  đúng số bước thật (#507).
- Cố định test độ tương phản chờ nền ổn định trước khi đo 7:1 (#514).

## [1.3.0] — 2026-12-12

### Tính năng mới và thay đổi đáng chú ý

- **16 Bảng phong cách và nhánh bất đối xứng theo mẫu** — thêm 6 Bảng phong
  cách designer (10 lên 16 preset, ADR 0107); các lát ADR 0108 A–D1 bổ sung
  hình học nhánh chung theo số hậu duệ, nhãn trên đường nhánh, nhánh Steamboat
  rung mực, họ Lantern/Toy/HQ (sao 5 cánh), độ thuôn Meadow trong trần 4px,
  bead Lantern đặt đúng điểm thấp nhất và Steamboat L1 nghiêng.
- **Hình Chủ đề theo Bảng phong cách (ADR 0110)** — preset shapes nay theo
  hình Chủ đề gốc (null topic shape) thay cho một hình cố định.
- **Dialog Thay đổi gần đây (ADR 0113)** — dialog hiện dữ liệu từ CHANGELOG,
  chỉ hiện một lần theo phiên bản.
- **Onboarding người dùng mới (ADR 0111)** — luồng giới thiệu cho người dùng
  mới (PO-O1..O10).
- **Dọn barrel L3 xong (ADR 0097)** — cắt toàn bộ nhóm còn lại khỏi mindmap
  barrel (parse, layouts, library, tree, types, fit, node-size, runtime…);
  import trực tiếp từ module nguồn.
- **Xem trước Bảng phong cách rõ hơn, tên không bị cụt** — hình xem trước thu
  nhỏ của từng Bảng phong cách nay vẽ đúng theo mẫu đó (màu nền, Chủ đề gốc
  và các nhánh), thay cho chấm màu và tên viết tắt trước đây; tên Bảng phong
  cách hiện đầy đủ kể cả trên màn hình điện thoại hẹp 360px.
- **Ngăn trái Thư viện và Ngăn chi tiết bên phải theo audit** — nhãn luôn hiện,
  mobile toàn khổ, tách nút đóng/thùng rác; right panel thành sheet, lớp menu,
  switch và accordion rõ ràng; floatbar mobile căn giữa không tràn trái.

### Sửa lỗi và cải thiện

- **Gỡ Vercel khỏi workflow và ngắt liên kết Git** — xoá hoàn toàn liên kết
  Vercel (script, secret/biến CI, tài liệu vận hành, origin OAuth) (#446);
  Cloudflare Pages là deploy chính duy nhất, GitHub Pages vẫn là mirror.

- **Bảng phong cách tự đổi sáng/tối cho lớp vỏ của app** — khi bạn chưa chọn
  rõ **Gam màu** (Sáng/Tối/Hệ thống), lớp vỏ của app sẽ sáng hoặc tối theo
  **Bảng phong cách** đang chọn, kể cả khi bạn đổi Bảng phong cách sau đó.
  Nếu bạn đã chọn rõ Sáng hoặc Tối trong Gam màu thì lựa chọn đó vẫn được giữ
  nguyên, Bảng phong cách chỉ đổi nền của Bản đồ.
- **Thẻ ở mép màn hình giúp đi tới Chủ đề cha/con đã khuất** — sau khi bạn
  chọn một Chủ đề, nếu Chủ đề cha hoặc Chủ đề con của nó nằm ngoài khung
  nhìn, ở mép màn hình sẽ hiện tối đa hai thẻ nhỏ cho mỗi hướng; chạm vào
  thẻ sẽ đưa khung nhìn tới Chủ đề đó mà không đổi mức phóng to hay lựa
  chọn. Khi chưa chọn Chủ đề nào thì không hiện thẻ.
- **Công tắc bật/tắt trong Ngăn chi tiết và menu Xem thêm dễ bấm hơn** —
  các mục bật/tắt nay hiện thành hàng có nhãn rõ ràng, giúp bạn thấy trạng
  thái đang bật hay tắt trước khi chạm.
- **AI agent trên trình duyệt đồng bộ được Chủ đề song ngữ và đặt phiên
  học tập** — các công cụ dành cho trợ lý AI chạy ngay trên trình duyệt
  (WebMCP) nay đồng bộ được Chủ đề có nội dung hai ngôn ngữ và đặt được
  phiên học tập (thời lượng, nhịp nhắc), bên cạnh việc sắp xếp lại nhánh
  trên Bản đồ vốn đã có sau lần phát hành 1.2.0.

### Sửa lỗi và cải thiện

- **Gỡ hoàn toàn liên kết triển khai cũ khỏi repo** — xoá script liên kết cũ, các tham chiếu secret/biến cũ trong CI và tài liệu vận hành hiện hành, và origin triển khai cũ khỏi danh sách origin OAuth được phép (cùng các test origin tương ứng); Cloudflare Pages là deploy chính duy nhất, GitHub Pages vẫn là mirror.
- **Thanh công cụ nổi tự ẩn khi không dùng** — thanh công cụ nổi của Chủ đề
  đang chọn nay tự ẩn khi bạn chạm ra ngoài, chạm vào một Chủ đề khác, hoặc
  mở một lớp phủ khác, để không che nội dung Bản đồ.

## [1.2.0] — 2026-12-11

### Tính năng mới

- **Bản đồ thu nhỏ (minimap)** — xem tổng quan sơ đồ và di chuyển nhanh tới
  vùng cần sửa, nhất là với bản đồ lớn (đã gộp).
- **Hẹn giờ tập trung (Pomodoro)** — đặt phiên học 10/25/50 phút, hiện lần học
  gần nhất của từng Chủ đề, nút bấm dễ chạm trên điện thoại (đã gộp).
- **Gửi báo cáo lỗi khi gặp sự cố** — chỉ khi bạn đồng ý; lần đầu dùng sẽ có
  bước hỏi rõ ràng, không gửi dữ liệu riêng tư (đã gộp).
- **Trang web nhanh và ổn định hơn** — trang nay được đưa lên mạng qua
  Cloudflare Pages (`kwanmind.pages.dev`) làm nơi phát hành chính, để mở nhanh
  hơn trên nhiều thiết bị (đã gộp, người dùng cuối không cần làm gì). Việc đưa
  trang lên qua Vercel tạm thời bị gỡ khỏi luồng phát hành.
- **Lưu Bản đồ vào Thư mục trên máy/host tĩnh (đồng bộ thư mục)** — khi bản web
  đang chạy trên host tĩnh, bạn có thể chọn một Thư mục trên máy của mình để lưu
  File bản đồ vào đó; app nhớ Thư mục đã chọn và hiện rõ đang lưu theo cách nào,
  không còn hiện nút lưu Google Drive không dùng được ở chế độ này (đã gộp).
- **Cài đặt giao diện gọn hai mục + 10 Bảng phong cách sẵn có** — Cài đặt nay
  tách rõ **Gam màu** (Sáng/Tối/Hệ thống, đổi lớp vỏ của app) và **Bảng phong
  cách** cho canvas, với 10 mẫu dựng sẵn để chọn xem trước rồi áp ngay; không
  còn phần tự tạo/sửa Bảng phong cách như trước. Bảng phong cách bạn đã lưu cũ
  sẽ được chuyển sang mẫu gần nhất và báo cho bạn một lần (đã gộp).
- **Bản đồ mẫu “Việt Nam ba miền”** — Bản mẫu mở đầu nay là bản đồ Việt Nam ba
  miền: gốc “Việt Nam ba miền” với ba miền Bắc/Trung/Nam, các tỉnh/thành và
  địa danh, đặc sản, lễ hội tiêu biểu, kèm Định nghĩa tiếng Việt cho từng
  Chủ đề (đã gộp).

### Sửa lỗi và cải thiện

- Nhiều sửa nhỏ trên điện thoại và màn hình lớn: nút dễ bấm hơn, chữ không bị
  tràn màn hình, menu không chồng lên nội dung.
- Nhãn trong Cài đặt và Thư viện rõ nghĩa hơn để tìm đúng chỗ cần bấm.

### Sau 1.2.0 (đã gộp, chưa phát hành)

- **Bảng phong cách tự đổi Sáng/Tối cho cả app** — khi bạn chưa chọn cứng
  Gam màu Sáng/Tối, chọn một Bảng phong cách sáng thì cả app theo sáng, chọn
  Bảng phong cách tối thì cả app theo tối, kể cả khi đổi Bảng phong cách
  sau này; nếu đã chọn cứng Sáng/Tối thì lựa chọn đó vẫn được ưu tiên (đã gộp).
- **Các nút bật/tắt trong Ngăn chi tiết và menu Xem thêm gọn và đều hàng**
  — mỗi mục bật/tắt nay nằm trên một hàng rõ ràng, dễ nhìn và dễ chạm hơn
  trên điện thoại (đã gộp).
- **Thanh lệnh nổi trên Bản đồ tự ẩn khi chạm ra ngoài** — chạm ra ngoài
  Bản đồ hoặc mở một lớp khác sẽ tự ẩn thanh lệnh, đỡ che nội dung đang xem
  (đã gộp).
- **Xem trước Bảng phong cách thật hơn** — hình Bản đồ thu nhỏ khi chọn
  Bảng phong cách nay vẽ đúng mẫu đó, và tên mẫu hiện đầy đủ ngay cả trên
  màn hình hẹp 360px (đã gộp).

## Cách phát hành

1. Gộp hết các PR đang mở còn chặn việc tạo tag/release.
2. Tăng `version` trong `package.json`, đổi mục `[Unreleased]` trên thành
   `## [x.y.z] — <ngày gộp>` và thêm mục `[Unreleased]` trống mới ở trên.
3. Tạo tag/release từ `main` sau khi CI xanh.

Quy ước phát hành hiện có trong `docs/devops.md` chỉ mô tả luồng
worktree → PR → CI `test` xanh → gộp `main` → deploy; chưa có quy ước riêng
về đánh số phiên bản/tag, nên phần trên là quy ước dự kiến cho 1.2.0.
