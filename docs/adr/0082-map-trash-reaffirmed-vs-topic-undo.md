# 0082 — Thùng rác Bản đồ: giữ nguyên ADR 0053 (đã triển khai), phân biệt với Hoàn tác Chủ đề; thêm Dọn hết Thùng rác thủ công

Status: accepted (PO design audit, 2026-12-10) — **does not supersede** ADR 0053 (`0053-library-trash-restore-on-device.md`); extends it on one point (decision 4 below). No feature code in this PR.

## Context (verified on `origin/main`, not assumed)

Brief này xuất phát từ tiền đề “xóa Bản đồ là mất hẳn” (`removeLibraryEntry` lọc bỏ entry, confirm “không hoàn lại”). Kiểm tra code hiện tại cho thấy tiền đề đã cũ:

- `src/lib/mindmap.ts:2262,2265,2364-2406`: entry mang `trashedAt`, `TRASH_RETENTION_MS = 30 ngày`, `trashLibraryEntry` / `restoreLibraryEntry` / `purgeExpiredTrash` / `liveEntries` / `trashedEntries` đã có; `removeLibraryEntry` giờ chỉ là hard-purge (Xóa hẳn) và bị chặn khi đó là Bản đồ live cuối cùng.
- `src/components/mindmap-studio.tsx:1809-1823,3346-3349,6116-6119`: Xóa → toast “Đã chuyển … vào Thùng rác” + Hoàn tác; link mây của entry đã trash bị bỏ qua khi re-import.
- `src/components/studio/LibraryPanel.tsx:640-674`: mục Thùng rác luôn hiện (badge khi >0), hàng có Khôi phục và Xóa hẳn hai bước (focus vào “Giữ lại”, nút Xóa hẳn ≥24px sau đường kẻ, dòng “Không cần xóa ngay…”); chuỗi ở `strings.ts:48-52`.
- `GLOSSARY.md:357-367`: đã định nghĩa Thùng rác / Khôi phục / Xóa hẳn theo ADR 0053.

**Phân biệt với “Thùng rác Chủ đề”:** không tồn tại thùng rác cho Chủ đề trong Bản đồ đang mở. ADR 0053 ghi rõ out-of-scope: Chủ đề đã Xóa được cứu bằng Lịch sử thay đổi / Hoàn tác tối đa 60 lần sửa gần nhất trong phiên (ADR 0041, ADR 0073) — khác hẳn Thùng rác Bản đồ (30 ngày, trên máy, khôi phục bằng Khôi phục chứ không phải Hoàn tác). Glossary đã nói đúng chỗ này (“Hoàn tác chỉ dùng cho toast ngay sau khi Xóa / undo trong phiên”).

## Decision

1. **Giữ nguyên toàn bộ ADR 0053** — không đổi số ngày, không đổi key lưu trữ, không sửa hành vi đã chạy và đã có test/e2e (`e2e/map-trash.spec.ts`). ADR này là bản ghi audit PO, không phải thiết kế lại.
2. **Xóa = vào Thùng rác, không còn đường xóa thẳng từ Thư viện.** Nút là “Xóa (vào Thùng rác)” (ADR 0078); confirm một dòng “Chuyển ‘X’ vào Thùng rác? Khôi phục được đến ngày {expiry}.” Không quay lại chữ “không hoàn lại” cho nút này — chỉ Xóa hẳn mới “không khôi phục được nữa” (đúng ADR 0073: mức nguy hiểm phải nói rõ tại nút).
3. **Thời hạn & dọn tự động:** 30 ngày kể từ `trashedAt`; mở app thì `purgeExpiredTrash` xóa hẳn các entry hết hạn cùng Lịch sử (`kwanmind.history.v1:<id>`) và liên kết mây. Hàng Thùng rác hiện ngày đã xóa, ngày hết hạn và “còn {n} ngày”.
4. **Mới — “Dọn hết Thùng rác” thủ công (đây là phần mở rộng duy nhất cần làm code sau này):** thêm một nút chữ ở tiêu đề mục Thùng rác, chỉ hiện khi có ≥1 entry. Bấm mở xác nhận hai bước trong khối (mẫu sẵn có của Xóa hẳn): dòng “Xóa hẳn tất cả {n} Bản đồ trong Thùng rác? Không khôi phục được nữa.”, focus mặc định vào “Giữ lại”, nút “Xóa hẳn tất cả” ở vị trí thấp nhất, màu `var(--danger)`, không gõ tên, không ấn giữ; Esc hủy. Đã dọn thì ẩn nút (trạng thái rỗng như hiện nay). Lý do: người dùng muốn dọn ngay không phải chờ đủ 30 ngày / mở app đúng lúc hết hạn; và một nút cho tất cả rẻ hơn n lần xác nhận từng hàng. Không đặt cạnh Khôi phục từng hàng.
5. **Khôi phục:** giữ `id`/tên, về thư mục cũ nếu còn (không còn thì gốc Thư viện), giữ liên kết mây, giữ Lịch sử; không tự mở Bản đồ. Toast Hoàn tác ngay sau khi Xóa là đường thứ hai, không thay thế mục Thùng rác.
6. **Xóa hẳn (từng cái hoặc dọn hết):** bỏ entry + Lịch sử trên máy + liên kết mây; **file thật trên mây/Drive không bao giờ bị app xóa** (ADR 0012). Chặn hard-purge Bản đồ live cuối cùng như hiện nay.
7. **Thư mục đi kèm:** Thư mục **không** vào Thùng rác (ADR 0020 giữ nguyên — xóa Thư mục đưa Bản đồ về gốc). Bản đồ trong Thùng rác giữ `folderId` cũ chỉ để Khôi phục về đúng chỗ; Thư mục bị xóa trong lúc Bản đồ nằm Thùng rác thì Khôi phục về gốc (đã có trong `restoreLibraryEntry`).
8. **Liên kết mây trong lúc nằm Thùng rác:** giữ nguyên record; import lại cùng file mây khi entry cũ đang trash tạo entry độc lập (ADR 0053 #7, đã triển khai ở `mindmap-studio.tsx:3346`). File mây đổi trong lúc trash → lần Lưu sau theo quy trình ADR 0012 (so trace, last-save-wins), không merge.
9. **Migrate dữ liệu cũ: không có gì để migrate.** `trashedAt` nằm trong cùng `LibraryState` (`kwanmind.maps.v2`); Bản đồ đã bị xóa hẳn bằng bản cũ trước ADR 0053 không còn entry nào để cứu — không tự hồi sinh, không suy diễn. Entry mang `trashedAt` từ bản cũ đọc thẳng, không đổi schema.

## Rejected

- Viết ADR thiết kế mới thay thế ADR 0053: trùng lặp và làm lệch lịch sử quyết định đã Accepted + đã triển khai. ADR này ghi audit thay thế phần “thiết kế lại” trong brief.
- Một “Thùng rác Chủ đề” riêng: đã bị ADR 0053 loại khỏi scope một cách có lý do — Chủ đề sống trong Lịch sử 60 lần sửa của chính Bản đồ đó; thêm một kho thứ hai sẽ có hai chỗ cứu cùng một nội dung và gây nhầm (đúng loại nhầm ADR 0078 đã dọn).
- Dọn hết bằng một cú bấm không xác nhận: Xóa hẳn hàng loạt là không hoàn lại, phải cùng mức xác nhận như Xóa hẳn từng cái (ADR 0073).

## Consequences

- PR này chỉ thêm ADR này; không đổi code, không đổi chuỗi, không đổi Glossary (định nghĩa hiện hành ở `GLOSSARY.md:357-367` đã khớp).
- Việc code còn lại (khi được giao riêng): nút “Dọn hết Thùng rác” ở `LibraryPanel.tsx` + chuỗi VI/EN trong `strings.ts` + e2e (dọn hết cần xác nhận hai bước, hủy giữ nguyên, danh sách trống sau khi dọn, Bản đồ live không bị đụng). Không đổi hàm lõi — tái dùng `removeLibraryEntry`/`purgeExpiredTrash` theo từng id đã trash.
- Lưu ý đặt số: hai ADR cùng số 0053 (hints và library-trash) đã tồn tại từ trước — ngoài scope của PR này, không đánh số lại.
