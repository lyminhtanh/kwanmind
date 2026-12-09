# Chữ giải thích Hạn chốt cho Việc lẫn Chủ đề thường + ngày hết hạn Thùng rác cụ thể và vị trí Xóa hẳn (amends ADR 0045, ADR 0052, ADR 0053)

Status: accepted (PO decision; implemented in `fix/due-trash-words`). Nguồn: feedback người dùng cuối ảo lần 10 (thư mục 5, mục 3–4 và "Tóm lại" điều 1+3). Amend ADR 0045 (đã có amendment "due-note-non-task" ở branch `fix/due-note-non-task`, commit 114e487), ADR 0052 (Hạn quick-pick), ADR 0053 (Thùng rác 30 ngày). Không supersede điều nào.

## Context

- Việc: mục **Hạn** trong Ngăn chi tiết chỉ có chữ "Hạn" + 4 nút nhanh + ô lịch. Người dùng phải đoán: hạn có nhắc không, nhắc lúc nào, xong/quá hạn thì sao.
- Chủ đề thường: branch `fix/due-note-non-task` (chưa merge) đã thêm dòng "Chủ đề này chưa phải Việc — đánh dấu Việc (checkbox) để gắn Hạn." Hai nơi cùng nói về Hạn dễ trùng/dịu chữ nếu mỗi nơi một kiểu.
- Thùng rác: chỉ ghi "Đã xóa ngày …" và "khôi phục được trong 30 ngày" — người dùng không biết 30 ngày tính từ đâu, hết hạn đi đâu. Nút đỏ "Xóa hẳn" nằm sát "Khôi phục" trên cùng hàng — tay run dễ bấm nhầm (dù đã có hộp hỏi lại).

## Decision — bảng chữ cuối cùng (VI là chữ trên UI; EN phải dịch tương ứng, giữ nguyên nghĩa)

| # | Nơi | Đối tượng | Chữ chốt (VI) | Vị trí |
|---|-----|-----------|----------------|--------|
| 1 | Ngăn chi tiết, nhóm Hạn | **Việc** (`done !== null`) | **`Ngày hạn giúp app nhắc việc này khi đến ngày — khi mở app. Đã xong thì không nhắc nữa.`** | Một dòng ngay dưới nhãn "Hạn", **trên** 4 nút bấm nhanh. Chỉ hiện khi nhóm Hạn hiện; không lặp ở chỗ khác. |
| 2 | Ngăn chi tiết, due-note | **Chủ đề thường** (không phải Root, `done === null`) | Giữ nguyên chữ của branch due-note-non-task: **`Chủ đề này chưa phải Việc — đánh dấu Việc (checkbox) để gắn Hạn.`** (khi node đã có `due` trong bộ nhớ: biến thể `dueNonTaskHasDue` hiện có). | Đúng vị trí branch đang làm (thay nhóm Hạn). **Không thêm** dòng giải thích Hạn (#1) ở đây. |
| 3 | Ngăn chi tiết | Root | Không dòng nào (giữ như branch). | — |
| 4 | Thư viện → Thùng rác, mỗi dòng | Bản đồ đã xóa | Dòng ghi ngày: **`Đã xóa {trashedDate} · Khôi phục được đến ngày {expiryDate}`** với `expiryDate = trashedAt + 30 ngày`, định dạng ngày/tháng/năm kiểu Việt (`dd/mm/yyyy`), cùng hàm format ngày đang dùng cho `trashedAtLabel`. | Ngay trong hàng Thùng rác (dòng chữ của entry), giữ nguyên "Đã xóa …", thêm mệnh đề hết hạn phía sau dấu `·`. |
| 5 | Thư viện → Thùng rác, đầu mục | Toàn mục | Thêm **một** dòng ghi chú duy nhất dưới tiêu đề mục: **`Qua ngày hết hạn, app xóa hẳn Bản đồ này khi mở app.`** | Một lần cho cả mục, không lặp mỗi dòng. |
| 6 | Hộp hỏi khi bấm Xóa (chuyển vào Thùng rác) | Bản đồ sắp xóa | **`Chuyển "X" vào Thùng rác? Khôi phục được đến ngày {expiryDate}.`** (thay câu cũ "…trong 30 ngày."; `expiryDate` = hôm nay + 30 ngày). Hộp hỏi Xóa hẳn giữ nguyên: "…? Không khôi phục được nữa." | — |
| 7 | Thư viện → Thùng rác, nút hành động | Mỗi entry đã xóa | **Khôi phục** là nút chính ở hàng hành động; **Xóa hẳn chuyển xuống hàng riêng ngay dưới hàng Khôi phục, cách ≥16px, không cùng một hàng flex với Khôi phục**, vẫn ≥48px và vẫn qua hộp hỏi lại như hiện nay. | Thứ tự dọc: [Khôi phục] / (khoảng cách ≥16px) / [Xóa hẳn]. |

EN tương ứng (để dev dịch nguyên nghĩa, không sáng tạo lại):

1. "The due date makes the app remind you about this task when the day comes — when you open the app. Once done, no more reminders."
2. Giữ nguyên EN của branch: "This topic is not a task yet — tick the checkbox to make it a task so you can set a due date."
4. "Deleted {trashedDate} · Can be restored until {expiryDate}"
5. "After that date, the app permanently deletes this map when you open the app."
6. "Move “X” to Trash? You can restore it until {expiryDate}."

## Rationale / chống trùng

- #1 và #2 là hai trạng thái loại trừ nhau (Việc vs Chủ đề thường): mỗi trạng thái đúng **một** dòng, không trạng thái nào có hai dòng giải thích Hạn chồng nhau. #1 không nhắc "đánh dấu Việc" (Việc đã có checkbox) và #2 không hứa "app sẽ nhắc" (Chủ đề thường không có hạn). Dòng #1 nói đúng cơ chế thật của ADR 0045: nhắc lazy khi mở app/foreground, một banner mỗi ngày, đã xong thì hết nhắc — không hứa push notification.
- Hạn hết hạn Thùng rác tính bằng `trashedAt + TRASH_RETENTION_MS` (hằng có sẵn ở `src/lib/mindmap.ts`, ADR 0053) — cùng mốc `purgeExpiredTrash` dùng khi mở app, nên chữ trên UI và hành vi thật khớp nhau từng ngày. Vẫn giữ số "30 ngày" ở dữ liệu/hằng, chỉ bỏ khỏi chữ hiển thị (#4, #6) vì ngày cụ thể trả lời đúng câu hỏi của người dùng.
- Tách Xóa hẳn xuống hàng riêng (không chỉ tăng gap ngang) vì trên màn hình hẹp hai nút cùng hàng rất dễ trượt tay sang nhau; hàng dọc + hộp hỏi lại là hai lớp chặn độc lập. Giữ nguyên hộp hỏi Xóa hẳn của ADR 0053 — ADR này không nới bất kỳ lớp chặn nào.

## Rejected

- Thêm dòng #1 cho cả Chủ đề thường lẫn Việc: Chủ đề thường lưu hạn không được (ADR 0045 amend), dòng đó sẽ hứa suông.
- Chỉ thêm gap ngang giữa Khôi phục và Xóa hẳn: vẫn cùng hàng, vẫn trượt tay được.
- Ghi "còn X ngày" thay ngày cụ thể: người dùng vẫn phải tự cộng ngày — đúng điều feedback chê ở "+7 ngày".

## Consequences cho dev (khi code)

- `strings.ts`: thêm `dueExplainer`, `trashRestoreUntil`, `trashExpiryNote`; sửa confirm xóa (`trashConfirm`) nhận `{date}`; VI+EN cùng cập nhật, EN theo bảng trên.
- Tính `expiryDate` từ `e.trashedAt + TRASH_RETENTION_MS` (dùng lại hằng, không hardcode 30); format bằng hàm ngày hiện có (`dd/mm/yyyy` ở VI, `mm/dd/yyyy` ở EN như các nhãn ngày khác).
- Hàng Thùng rác trong `LibraryPanel.tsx`: hai hàng nút xếp dọc như #7. E2E `map-trash.spec.ts` cập nhật kỳ vọng chữ + vị trí tương đối (Xóa hẳn không cùng hàng).
- Reopen: PR/PO vòng sau vẫn kẹt chữ Hạn ở mức "dừng lại lâu nhất" sau khi #1 lên UI, thì sửa chữ tại `strings.ts` và amend ADR này — không đổi cơ chế Hạn/Thùng rác trong cùng một sửa chữ.
