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
- **Trang web nhanh và ổn định hơn** — thay đổi cách đưa trang lên mạng để mở
  nhanh hơn trên nhiều thiết bị (đã gộp, người dùng cuối không cần làm gì).

### Sửa lỗi và cải thiện

- Nhiều sửa nhỏ trên điện thoại và màn hình lớn: nút dễ bấm hơn, chữ không bị
  tràn màn hình, menu không chồng lên nội dung.
- Nhãn trong Cài đặt và Thư viện rõ nghĩa hơn để tìm đúng chỗ cần bấm.

### Chưa có trong bản này

- **Bản đồ mẫu Việt Nam ba miền** — mới có quyết định thiết kế (ADR), phần
  bản mẫu thực tế còn ở PR đang mở, chưa gộp nên chưa tính vào 1.2.0 cho tới
  khi PR đó được gộp. Khi gộp xong sẽ bổ sung mục này trước lúc tạo tag.

## Cách phát hành (khi đủ điều kiện)

1. Gộp hết các PR đang mở còn chặn việc tạo tag/release.
2. Tăng `version` trong `package.json` lên `1.2.0`, đổi mục trên thành
   `## [1.2.0] — <ngày gộp>` và thêm mục `[Unreleased]` trống ở trên.
3. Tạo tag/release `v1.2.0` từ `main` sau khi CI xanh.

Quy ước phát hành hiện có trong `docs/devops.md` chỉ mô tả luồng
worktree → PR → CI `test` xanh → gộp `main` → deploy; chưa có quy ước riêng
về đánh số phiên bản/tag, nên phần trên là quy ước dự kiến cho 1.2.0.
