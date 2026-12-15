# Kwanmind — Vẽ ý nghĩ, nhẹ như mây

Kwanmind giúp bạn vẽ một **Bản đồ** tư duy thật dễ: thêm **Chủ đề**, viết thêm **Định nghĩa** cho mỗi Chủ đề, đánh dấu việc đã xong và xem lại bằng **Dàn ý** — tất cả ngay trên trình duyệt, không cần tạo tài khoản.

**Dùng ngay:** [kwanmind.pages.dev](https://kwanmind.pages.dev)

![Bản đồ mẫu trên màn hình vẽ](docs/images/01-canvas.png)

## Video giới thiệu

![Video giới thiệu Kwanmind](docs/videos/kwanmind-intro.mp4)

Xem cách tạo và sửa một Bản đồ trên bản desktop, rồi trình bày thử với chủ đề Toy Room.

## Tính năng chính

- **Vẽ và sắp xếp dễ dàng** — thêm Chủ đề con, thu gọn hoặc mở rộng từng nhánh, kéo thả để sắp xếp lại. Nhiều cách bày trí để bạn chọn cách nhìn vừa mắt nhất.
- **Hai cách xem một Bản đồ** — xem dạng hình vẽ trên màn hình, hoặc chuyển sang **Dàn ý** dạng danh sách để đọc và sửa nhanh như soạn văn bản.
- **Mức chi tiết** — chọn xem gọn, chi tiết hay đầy đủ. Đang xem gọn vẫn giữ nguyên mọi Chủ đề, chỉ ẩn bớt để màn hình đỡ rối.
- **Ngăn chi tiết** — bấm vào một Chủ đề để xem và sửa Định nghĩa, hạn việc, biểu tượng và màu nhãn ngay bên cạnh màn hình vẽ.
- **Thư viện và Bản mẫu** — mọi Bản đồ bạn tạo đều nằm ở Thư viện để mở lại khi cần. Chưa biết bắt đầu từ đâu? Hãy mở **Bản mẫu** có sẵn rồi sửa theo ý mình.
- **Lưu và mang theo dễ dàng** — lưu Bản đồ vào máy, sao lưu ra file, hoặc liên kết với Google Drive của chính bạn nếu muốn mở ở thiết bị khác. Muốn gửi cho người khác đọc? Hãy tạo liên kết chỉ-đọc hoặc xuất Bản đồ thành ảnh, file PDF hay một trang web nhỏ mở được ngoại tuyến.
- **Hai ngôn ngữ** — giao diện tiếng Việt và tiếng Anh; mỗi Chủ đề có thể ghi cả hai thứ tiếng.

## Cách dùng nhanh cho người mới

1. Mở [kwanmind.pages.dev](https://kwanmind.pages.dev) — lần đầu app tạo sẵn một Bản đồ mẫu, cứ sửa thoải mái, không sợ làm hỏng.
2. Bấm vào một Chủ đề rồi bấm nút thêm Chủ đề con để viết ý mới. Nhấn Enter để thêm ý ngang hàng, phím Tab để thụt ý vào sâu hơn.
3. Chuyển qua lại giữa màn hình vẽ và **Dàn ý** bằng nút trên màn hình — đó là cùng một Bản đồ, sửa ở đâu cũng thấy ở đó.
4. Khi ưng ý, lưu Bản đồ vào Thư viện. Muốn gửi bạn bè xem, hãy dùng nút chia sẻ để tạo liên kết chỉ-đọc.

Chỉ vậy thôi — không cần đăng ký, không cần cài đặt.

## Ảnh chụp màn hình

![Bản đồ ở chế độ Dàn ý](docs/images/02-outline.png)

*Một Bản đồ nhìn dưới dạng Dàn ý — sửa trực tiếp ngay trong danh sách.*

![Thư viện Bản đồ](docs/images/03-library.png)

*Thư viện: mọi Bản đồ đã lưu đều nằm ở đây để mở lại khi cần.*

![Ngăn chi tiết của một Chủ đề](docs/images/04-detail.png)

*Chọn một Chủ đề: thanh công cụ nổi hiện các việc thêm Chủ đề con, sửa chữ, tập trung nhánh, đánh dấu việc và thu gọn Chủ đề — chụp trên bản desktop với chủ đề Toy Room.*

![Bản đồ ở chế độ Trình bày](docs/images/05-present.png)

*Chế độ Trình bày: xem từng Chủ đề một để giới thiệu mạch ý của bạn.*

![Bản đồ trên điện thoại](docs/images/06-mobile.png)

*Trên màn hình điện thoại hẹp, Bản đồ vừa khung chỉ với một chạm.*

## Một số lưu ý

- Mặc định, Bản đồ chỉ nằm trên thiết bị này cho đến khi bạn lưu ra file hoặc liên kết với Google Drive của mình. Hãy xuất file sao lưu nếu bạn đổi máy hay xoá dữ liệu trình duyệt.
- Liên kết chỉ-đọc mở được với bất kỳ ai có liên kết đó, nên hãy gửi cho đúng người bạn muốn xem.
- Ứng dụng làm việc ngoại tuyến sau lần mở đầu tiên; một số tiện ích như giọng đọc Chủ đề và hẹn giờ tập trung là tuỳ chọn, tắt mặc định, bật khi cần trong Ngăn chi tiết.

## Tự chạy thử trên máy của bạn (tuỳ chọn)

Chỉ cần khi bạn muốn xem thử trước ở máy nhà — người dùng bình thường chỉ cần mở liên kết ở trên:

```bash
npm ci
npm run dev
```

rồi mở địa chỉ máy tính hiện ra trong cửa sổ làm việc.

## Đóng góp và liên hệ

- Cách ứng dụng vận hành và các quyết định thiết kế được ghi lại trong thư mục `docs/` của dự án.
- Muốn góp ý hay báo lỗi, hãy mở một mục góp ý ngay tại kho lưu trữ này trên GitHub, kèm một câu mô tả ngắn bạn đã làm gì và mong đợi điều gì.

Cảm ơn bạn đã dùng Kwanmind — chúc bạn vẽ thật nhiều ý nghĩ hay.
