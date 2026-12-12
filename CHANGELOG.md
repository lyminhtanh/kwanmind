# Changelog

Mọi thay đổi đáng chú ý của Kwanmind được ghi lại ở đây, theo định dạng
[Keep a Changelog](https://keepachangelog.com/) và
[Semantic Versioning](https://semver.org/).

## [Unreleased] — bản nháp 1.2.0

> **Trạng thái:** bản nháp để chuẩn bị phát hành 1.2.0 — **chưa tạo tag/release**.
> Chỉ khi các PR đang mở (liệt kê ở cuối file này khi mở PR) đã gộp xong mới
> được tăng `version` trong `package.json` từ `1.0.0` lên `1.2.0` và tạo tag.
> Lần này không đổi `package.json`.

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

## Cách phát hành (khi đủ điều kiện)

1. Gộp hết các PR đang mở còn chặn việc tạo tag/release.
2. Tăng `version` trong `package.json` lên `1.2.0`, đổi mục trên thành
   `## [1.2.0] — <ngày gộp>` và thêm mục `[Unreleased]` trống ở trên.
3. Tạo tag/release `v1.2.0` từ `main` sau khi CI xanh.

Quy ước phát hành hiện có trong `docs/devops.md` chỉ mô tả luồng
worktree → PR → CI `test` xanh → gộp `main` → deploy; chưa có quy ước riêng
về đánh số phiên bản/tag, nên phần trên là quy ước dự kiến cho 1.2.0.
