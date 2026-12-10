# ADR 0089 — Máy mới tự phát hiện liên kết mây qua thư mục Drive của chính người dùng, không cần tài khoản Kwanmind

Status: proposed (PO vòng EU 4, luồng 15, điểm 1+4). Amends ADR 0012 (per-browser/device
IndexedDB links) and ADR 0026 (Drive backend); reaffirms ADR 0038 (media refs), ADR 0064/0067
(panel presentation). Nguồn EU: "cloud link/fileId chỉ lưu IndexedDB thiết bị hiện tại, máy mới
không tự thấy; trạng thái sạch giả dối khi máy khác đã sửa".

## Context

- `CloudLinkRecord` (FSA handle hoặc Drive `fileId` + trace `content`) chỉ nằm IndexedDB
  `kwanmind-cloud-links` của một trình duyệt/thiết bị (`src/lib/cloud-link.ts:5-6`, `:39`,
  `:57-58`; `putCloudLink`/`getCloudLink` `:124-141`). Máy mới mở cùng Bản đồ nhập tay thì
  không có record, không biết file mây nào là của nó (`mindmap-studio.tsx:3370+` tạo file mới
  khi `rec` rỗng).
- Identity duy nhất mang theo được hôm nay là hậu tố 8 ký tự từ `entryId` trong tên file Drive
  (`driveFileNameFor`, `mindmap-studio.tsx:3294-3297`); file JSON không chứa `entryId` đầy đủ,
  dễ trùng 8 ký tự và đổi tên làm mất dấu.
- "Sạch" hiện là so sánh cục bộ với trace đã lưu (`normalized === content`,
  `mindmap-studio.tsx:3340-3345`; xung đột khi `normalized !== rec.content` → xác nhận ghi đè
  last-save-wins `:3346-3355`). Máy thứ hai chưa từng liên kết không có trace nên chẳng kiểm
  được gì; máy thứ hai đã liên kết mà chưa tải lại cũng báo sạch sai khi máy kia đã lưu.
- Ảnh/File đính kèm chỉ là ref trong file, blob nằm media store của thiết bị (ADR 0038;
  GLOSSARY.md:49,105-116) — liên kết mây mang theo không mang blob theo.

## Decision

1. **Không tài khoản, không máy chủ Kwanmind.** Việc "phát hiện" dùng chính Google Drive của
   người dùng làm sổ liên kết: khi đã đăng nhập Drive trên máy mới (token vẫn chỉ ở thiết bị,
   ADR 0026), app liệt kê thư mục `Kwanmind/` hiện hữu (`listDriveFiles`/`ensureKwanmindDriveFolder`,
   `src/lib/drive/drive.ts:66-110`) và đối chiếu với Thư viện cục bộ. Không thêm server, không
   thêm tài khoản Kwanmind, không đổi mô hình explicit-save/last-save-wins của ADR 0012/0026.
2. **File Drive tự khai danh tính bằng `appProperties`** (metadata của Drive, không sửa nội
   dung JSON của File bản đồ): mỗi lần tạo/cập nhật file qua app, đặt
   `appProperties.kwanmindEntryId` (entryId đầy đủ), `kwanmindSavedAt` (ISO), và giữ nguyên
   hậu tố `-{id8}` trong tên file làm fallback cho file cũ tạo trước ADR này. Đọc qua
   `files.list` lấy thêm trường `appProperties` cạnh `modifiedTime` đã có
   (`drive.ts:14,55,67`). File JSON, import/export, OPML không đổi định dạng.
3. **Đối chiếu trên máy mới — đề xuất, không tự nhập im lặng:** với mỗi file trong `Kwanmind/`
   khớp `entryId` đầy đủ, hoặc (fallback) khớp duy nhất hậu tố `id8` **và** tên suy từ slug,
   mà Thư viện cục bộ chưa có entryId đó: hiện một danh sách đề xuất "Máy này thấy N bản đồ
   trên mây chưa có ở đây" với tên file + giờ sửa, người dùng chọn từng cái mới nhập về
   (tải file, tạo entry mới giữ nguyên entryId nếu chưa trùng, đặt trace `content` = nội dung
   vừa tải). Trùng entryId nhưng khác thiết bị (đã có bản cục bộ): chỉ hiện trạng thái
   "cùng một Bản đồ, file mây mới hơn" ở bước 5, không tự hợp nhất, không tự ghi đè.
   Không khớp duy nhất (trùng `id8`, thiếu appProperties) → không đoán: hiện tên file để
   người dùng tự chọn "Đây là Bản đồ … của tôi" mới liên kết bằng tay.
4. **Backend FSA không phát hiện được — nói thẳng, không giả vờ:** `FileSystemFileHandle`
   không mang sang thiết bị/trình duyệt khác (`cloud-link.ts:32-35`, ADR 0012). Máy mới với
   bản đồ FSA chỉ có đường thủ công sẵn có (tải xuống/thư mục mây, mở lại) hoặc chuyển sang
   backend Drive. Panel giữ nguyên các dòng trạng thái ADR 0064; ADR này không thêm luồng
   phát hiện cho FSA.
5. **Hết "sạch giả dối":** trạng thái "Đã lưu lên mây" chỉ đúng với trace của chính thiết bị
   đó (nội dung lúc mở/lưu gần nhất, `cloud-link.ts:28-29`). Trước mỗi lần Lưu và khi mở
   panel Cloud, nếu có token Drive thì so `modifiedTime`/tải file với trace: file mây khác
   trace mà bản cục bộ chưa tải lại → hiện "Có bản mới hơn trên mây (máy khác đã lưu)" và
   nút Lưu đi qua xác nhận ghi đè sẵn có (last-save-wins, không merge, ADR 0012/0026);
   không có token/không tải được → giữ trạng thái cũ kèm gợi ý đăng nhập lại (ADR 0064), không
   tự khẳng định sạch. Không có autosave mây, không tự kéo bản mới về khi đang sửa dở.
6. **Ảnh/File đính kèm không đi theo liên kết:** file mây chỉ chứa ref (ADR 0038). Bản nhập
   từ phát hiện ở quyết định 3 hiện node không ảnh và thông báo sẵn có kiểu "ảnh/file không
   có trên máy này" (GLOSSARY.md:49), không lỗi, không spinner treo. Blob đồng bộ là kênh
   riêng tương lai (ADR 0018-style nếu có), ngoài phạm vi ADR này.
7. **Giới hạn riêng tư giữ nguyên:** phát hiện chỉ đọc thư mục `Kwanmind/` do app tạo trong
   Drive của chính người đã đăng nhập, phạm vi `drive.file` (ADR 0026); `entryId`/`fileId`
   không phải bí mật nhưng không gửi đi đâu ngoài Drive của chủ sở hữu; tên Bản đồ trong
   danh sách đề xuất chỉ hiện trên thiết bị đã đăng nhập. Ai đăng nhập cùng tài khoản Google
   đó trên máy khác sẽ thấy cùng danh sách — đây là hệ quả chấp nhận, diễn đạt ở dòng gợi ý
   một câu trong danh sách đề xuất.

## Không đổi

ADR 0006 (không máy chủ Kwanmind), 0012 (mỗi Bản đồ tối đa một file mây, lưu tường minh,
last-save-wins, xoá entry không xoá file mây), 0026 (một `Kwanmind/` folder, `drive.file`,
token chỉ ở thiết bị), 0038 (media ref-only), 0064/0067 (card/panel, nút bấm mở panel).
FSA path, định dạng File bản đồ JSON, OPML, chia sẻ `#map=` đều không đổi.

## Hệ quả chấp nhận

- Cần một lần đăng nhập Drive trên máy mới trước khi phát hiện chạy — không đăng nhập thì
  không khác gì hôm nay (thủ công), và UI không được hứa "tự tìm thấy" nếu chưa đăng nhập.
- File tạo trước ADR này chỉ có hậu tố `id8`: phát hiện mờ hơn (chỉ khi khớp duy nhất),
  chấp nhận kèm đường liên kết tay ở quyết định 3.
- Thêm `appProperties` vào upload Drive là thay đổi metadata, không đổi nội dung file; file
  bị sửa tay ngoài app mất `savedAt` tin cậy thì dựa vào `modifiedTime` của Drive.

## Verification (cho ticket triển khai)

- E2E/unit: file tạo bởi bản mới có `appProperties.kwanmindEntryId` đầy đủ; máy "mới"
  (IndexedDB rỗng) đăng nhập Drive thấy danh sách đề xuất đúng các file chưa có entryId,
  nhập một cái tạo đúng một entry, trace = nội dung tải về, trạng thái không hiện "sạch giả"
  khi file mây đã đổi sau lúc nhập; trùng `id8` không tự liên kết.
- Thủ công: hai trình duyệt cùng một tài khoản Drive, sửa+lưu ở A, mở B chưa tải lại → B báo
  có bản mới hơn trước khi Lưu; ghi đè vẫn qua xác nhận hiện hữu.
