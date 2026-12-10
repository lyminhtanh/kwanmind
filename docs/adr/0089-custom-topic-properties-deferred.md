# ADR 0088 — Trường tuỳ ý theo Chủ đề: chưa làm bản đầy đủ; chỉ duyệt lát cắt Text hẹp nếu sau này làm (PO: người quen Notion/Obsidian, EU vòng 4 luồng 11)

## Bối cảnh

Người quen Notion/Obsidian kỳ vọng mỗi Chủ đề có các trường tự định nghĩa
(Text/Select/Date/Checkbox) để phân loại/lọc. Kwanmind hiện **không có**
khái niệm này: một Chủ đề là danh sách trường cố định trong mã nguồn
(`src/lib/mindmap.ts:162-189` — `text`, `def`, `done`, `icon`, `url`,
`image`, `attachments`, `shape`, `color`, `due`), và từng trường đặc biệt
đều phải qua ADR riêng + sanitize khi nhập + báo cáo trường bị bỏ
(recall: `url` bị bỏ nếu không phải http/https là `src/lib/mindmap.ts:2236-2241`;
`due` bị bỏ nếu ngày không hợp lệ là `src/lib/mindmap.ts:2230-2234`; GLOSSARY
mục Liên kết ngoài `GLOSSARY.md:96` và Hạn `GLOSSARY.md:274`). Thêm
trường tuỳ ý không phải "thêm một ô nhập" — nó là thêm một hệ lược đồ
(schema) động vào File bản đồ.

## Quyết định

**Chưa làm trường tuỳ ý.** Lý do, kèm bằng chứng là việc một tính năng
đầy đủ sẽ phải chạm tất cả các mặt sau trong khi chưa có nhu cầu đã đo:

1. **Định nghĩa trường phải lưu ở đâu?** Notion lưu schema theo database.
   Kwanmind chỉ có Bản đồ gồm các Chủ đề (`GLOSSARY.md:76-77`); không có
   thực thể "bảng/collection" để treo schema. Lựa chọn duy nhất là lưu
   định nghĩa trường (tên + loại + tuỳ chọn Select) **ở cấp Bản đồ**
   trong File bản đồ — tức mở rộng `MapState`
   (`src/lib/mindmap.ts:196-203`, hiện chỉ có `nodes/links/langs/title/
   source/nextId`) và mọi đường import/export phải mang theo, validate,
   và báo cáo bỏ qua khi sai định dạng, giống hệt cách `due`/`url` đang
   bị làm ở `src/lib/mindmap.ts:2230-2241`.
2. **Không ai lọc/sắp xếp theo trường tuỳ ý là dùng được một nửa.**
   Mặt lọc/sắp xếp hiện có duy nhất theo dữ liệu Chủ đề là Dàn ý chỉ hiện
   Việc chưa xong + sắp hạn (`GLOSSARY.md:271`, mã `compareDue` tại
   `src/components/studio/OutlineView.tsx:329`). Người quen Notion sẽ
   trông đợi lọc `Trạng thái = Đang làm` và sắp theo Date — tức thêm
   một hệ truy vấn mới, không phải tái dùng `compareDue`.
3. **Ngăn chi tiết đã quá tải có chủ đích.** Ngăn chi tiết giữ các
   nhóm trang trí sau disclosure ≥48px (`GLOSSARY.md:64`) và một Chủ đề
   không phải Việc chỉ hiện một dòng chuyển đổi (`GLOSSARY.md:64`,
   đoạn "A non-Việc topic shows one line plus a switch"). Nhiều hàng
   trường tuỳ ý mặc định mở sẽ phá vỡ kỷ luật này; mặc định đóng thì
   người dùng mới không tìm thấy.
4. **Xuất nhập không đồng nhất ngay từ đầu.** OPML hiện chỉ mang
   cấu trúc cây + chữ + Định nghĩa (`_note`), ghi rõ checkbox/icon/
   liên kết chéo/Mức không qua được (`src/lib/opml.ts:1-11`), export
   chỉ viết `text/_note/imageRef/attachmentRefs`
   (`src/lib/opml.ts:71`). Trường tuỳ ý sẽ mất trong OPML — cần nói
   rõ ngay trên UI xuất, không lặng lẽ. JSON thì giữ được nếu có
   schema (theo mẫu serialize ở
   `src/lib/mindmap.ts:2312`), và luồng dán AI ngoài
   (`GLOSSARY.md:346`) sẽ làm rơi các trường lạ khi nhập cho tới khi
   prompt + validator được mở rộng.
5. **Giới hạn phải chốt trước khi có schema động** (nếu không, Bản đồ
   phình vô hạn trong File bản đồ): trần số trường theo Bản đồ, độ dài
   tên, số tuỳ chọn Select, và giá trị rỗng vs chưa đặt — mỗi quyết
   định đều là quyết định File bản đồ (ADR 0003), không đổi lặng lẽ.

## Nếu sau này làm: lát cắt tối thiểu đã duyệt trong ADR này

Chỉ khi có nhu cầu đo được (vd ≥3 Bản đồ của cùng một người dùng cần
phân loại theo cùng một bộ trường), làm đúng lát cắt này — không hơn:

- **Loại trường: chỉ Text** ở v1. Select/Date/Checkbox bị loại vì
  Select cần quản lý danh sách tuỳ chọn + đổi tên/xoá tuỳ chọn đang
  được dùng, Date nhân đôi với Hạn (`due`, ADR 0045/0085,
  `GLOSSARY.md:274`), Checkbox nhân đôi với Việc/`done`
  (`src/lib/mindmap.ts:166-167`, `GLOSSARY.md:268`). Text là loại duy
  nhất không trùng trường có sẵn nào.
- **Ai tạo:** chủ Bản đồ, tại Ngăn chi tiết của Chủ đề đang chọn,
  nút "Thêm trường" trong một nhóm disclosure mới đóng mặc định
  (theo kỷ luật `GLOSSARY.md:64`), đặt tên trường + nhập giá trị cho
  đúng Chủ đề đó. Không có màn quản lý schema riêng ở v1.
- **Giới hạn:** tối đa **5 trường theo Bản đồ**, tên ≤ 40 ký tự,
  giá trị ≤ 500 ký tự; giá trị lạ/không đúng định dạng khi nhập bị
  bỏ và báo cáo (theo mẫu `src/lib/mindmap.ts:2230-2241`), không báo
  lỗi cứng.
- **Hiển thị:** trong Ngăn chi tiết dưới nhóm disclosure "Trường tuỳ
  ý"; **không** hiện trên canvas (giữ canvas là chữ + định nghĩa ngắn,
  `GLOSSARY.md:76-77`).
- **Lọc/sắp xếp: không ở v1.** Chỉ xem/sửa tại Chủ đề đang chọn.
  Lọc theo trường là ADR riêng sau khi lát cắt Text chứng minh được
  giá trị; cấm hứa trong UI.
- **Giữ/mất khi xuất:**
  - File bản đồ JSON: **giữ** (schema + giá trị nằm trong File).
  - Sao chép/dán Nhánh: **giữ nếu định nghĩa trường khớp Bản đồ đích**;
    nếu Bản đồ đích chưa có trường trùng tên, dán vẫn thành công,
    các trường lạ bị bỏ kèm thông báo (theo tinh thần "blob absent →
    notice, never an error" ở `GLOSSARY.md:49`).
  - OPML: **mất**, và phải ghi trên thẻ xuất "Trường tuỳ ý không đi
    qua OPML" cạnh dòng việc-đã-biết là checkbox/icon không qua được
    (`src/lib/opml.ts:1-11`).
  - Dán từ AI ngoài / nhập JSON lạ: trường Text không đúng định dạng
    bị bỏ + báo cáo; không tự sinh trường mới từ dữ liệu dán.

## Hệ quả

Kết luận là "chưa" chứ không phải "không bao giờ": bằng chứng nặng
nhất không phải kỹ thuật mà là thứ tự ưu tiên — mọi trường đặc biệt
hiện có (Hạn, Liên kết ngoài, Nhãn màu, Hình dạng) đều đi qua ADR
riêng với hành vi nhập/bỏ rõ ràng, và trường tuỳ ý đầy đủ sẽ phá
vỡ kỷ luật đó ở cả schema, Ngăn chi tiết, lọc, và ba đường xuất
nhập cùng lúc. Lát cắt Text-trên đã chốt sẵn để khi nhu cầu đo
được xuất hiện thì triển khai không phải mở lại các quyết định
trên.
