# ADR 0095 — Việc lặp: lăn hạn tại chỗ khi đánh dấu xong (PO thiết kế, chưa code)

PO decision (extends ADR 0045 Hạn cho Việc + ADR 0085 Lưu/Xoá hạn; EU vòng 5 luồng 19 điểm 4):
hỏi "Việc có hạn lặp thì xong sinh lần tiếp theo thế nào". **Quyết định này chỉ chốt thiết kế;
PR này không gồm code.** Việc triển khai là một vé riêng sau PR này.

## Quyết định

**1. Sinh lần tiếp theo = lăn hạn tại chỗ trên cùng một Chủ đề, không tạo Chủ đề mới.**
Khi người dùng tự đánh dấu xong một Việc lặp (`done:false→true`, mọi đường vào đều qua
`setDone` ở `src/components/mindmap-studio.tsx:5362`/`:5887`): trong cùng một bước Hoàn tác,
`done` trở lại `false` và `due` nhảy sang ngày kế. Việc không bao giờ ở trạng thái "đã xong"
lâu hơn một bước sửa — đúng kỳ vọng "xong việc này → việc hiện lại cho kỳ sau".

Lý do không sinh bản sao (copy) sang anh em mới: bản sao phải quyết clone cây con, ảnh/file
đính kèm (`im`/`at`, ADR 0038/0042), Liên kết chéo và Tiến độ — mỗi quyết định là một mặt
phiền toái mới, và người dùng thấy hai Việc giống hệt nằm cạnh nhau. Lăn tại chỗ giữ nguyên
Định nghĩa, cây con, ảnh, nhãn màu; cái giá phải trả ghi thẳng ở Hệ quả.

**2. Ba kiểu lặp tối thiểu, không hơn ở v1:** `daily` (Hằng ngày), `weekly` (Hằng tuần, cùng
thứ trong tuần), `monthly` (Hằng tháng, cùng ngày trong tháng). Không có "mỗi N ngày",
"ngày làm việc", "kết thúc vào ngày X" ở v1 — thêm khi PO sau chứng minh nhu cầu.

Ngày kế tính từ **ngày hạn hiện tại** nếu đánh dấu đúng hạn hoặc sớm hơn
(`next = due + period`); nếu đánh dấu muộn (`due < today`) thì `next = today + period` —
tránh chuỗi hạn đã-quá-hạn nối tiếp nhau mà người dùng chưa kịp làm. Hằng tháng kẹp ngày
cuối tháng (31/1 → 28 hoặc 29/2); kỳ sau tính từ ngày đã kẹp nên có thể trôi ngày
(28/2 → 28/3) — chấp nhận ở v1, ghi trên UI "mỗi tháng" chứ không hứa đúng ngày 31.

Bỏ đánh dấu xong (untick) một Việc lặp **không** lăn ngược hạn: hạn đã nhảy chỉ quay lại
được bằng Hoàn tác (một bước) hoặc Lịch sử thay đổi. Hệ thống không bao giờ tự tick
(ADR 0045: hạn không tick Việc — chiều ngược lại cũng giữ).

**3. Lưu ở đâu — cùng chỗ với Hạn, chỉ trên Việc.** Field File tuỳ chọn mới `rpt`
(`"daily"|"weekly"|"monthly"`) trên `TopicInput` (cạnh `due` ở `src/lib/mindmap.ts:71`)
và `Topic.rpt` (cạnh `due` ở `src/lib/mindmap.ts:185`). Quy tắc thừa hưởng ADR 0045
(amendment "due task-only"): chỉ serialize khi `done !== null`
(`src/lib/mindmap.ts:2461` — `cleanDue` cùng hàng này); parse/sanitize theo mẫu
`skippedDueDates` (`src/lib/mindmap.ts:2353`): giá trị lạ bị bỏ và báo khi nhập
(`skippedRecurrences`), không làm hỏng cả File, tương thích ngược (File cũ không có
`rpt` = Việc không lặp).

Lặp **bắt buộc có Hạn**: không có `due` thì `rpt` vô nghĩa. Ở Ngăn chi tiết, bộ chọn lặp
chỉ hiện trên Việc (như ô Hạn) và bị khoá kèm dòng giải thích "Đặt Hạn trước để lặp —
kỳ sau tính từ Hạn" khi chưa có hạn; xoá hạn (ADR 0085, áp dụng ngay) cũng gỡ lặp.
Việc → Chủ đề thường (bỏ checkbox) rơi rụng `rpt` khi lưu như `due` đã rơi.

**4. Hiển thị badge — icon + chữ, không màu-trơ (như badge Hạn ADR 0045).**
Trên canvas và Dàn ý: `↻ Hằng ngày · Còn 2 ngày` / `↻ Hằng tuần · Quá hạn 3 ngày`,
kèm `aria-label` đầy đủ. Nhánh "Việc lặp đã xong" không tồn tại (xem quyết định 1) nên
không cần badge đã-xong riêng.

**5. OPML / AI-paste / clipboard mất gì.**
- **OPML: mất cả `due` lẫn `rpt`** — đúng hiện trạng (`src/lib/opml.ts:4` chỉ mang cây,
  chữ và `_note`; xuất ở `:70` không có due). Nhập OPML lại là Việc không hạn không lặp.
- **Clipboard nội bộ (copy/dán Chủ đề): giữ `rpt`** như `due` đang được giữ
  (`src/lib/topic-clipboard.ts:52`, sanitize khi dán ở `:118`) — dán sang máy khác không
  mất kỳ lặp.
- **AI-paste qua File bản đồ:** giữ, vì nằm trong File JSON như `due`.

**6. Lịch sử ghi gì.** Lần lăn là một Bước thay đổi chứa đồng thời `done` + `due` (và nhãn
mới `recur`) — Hoàn tác một lần khôi phục đúng Việc chưa xong với hạn cũ. Cần thêm kind
`recur` vào `HistoryChangeKind` (`src/lib/studio.ts:183`) và đếm trong
`diffHistoryCounts` (`src/lib/studio.ts:211`, cạnh `due`/`done`) để dòng Lịch sử đọc
"Việc lặp: hạn 2026-12-10 → 2026-12-17" thay vì hai dòng rời kinh ngạc.

## Hệ quả

- Ưu: độ sâu thay đổi bằng đúng cửa Việc hiện có (field + sanitize + badge + Lịch sử),
  không cơ chế nhắc hạn mới (gói `feature-due-reminders` ADR 0045 tự hưởng lợi: Việc lặp
  luôn "chưa xong" nên banner nhắc hạn vẫn tính nó mỗi kỳ).
- Giá phải trả, nói thẳng: (a) mất dấu vết "đã làm xong kỳ trước vào ngày nào" trên chính
  Chủ đề — Lịch sử thay đổi là nơi duy nhất thấy mốc đó, và chỉ trên máy này (ADR 0041);
  (b) cây con của Việc lặp **giữ nguyên trạng thái checkbox cũ** sau khi lăn — nếu Chủ đề
  con là checklist đã tick hết, kỳ mới bắt đầu với checklist đã tick; người dùng tự bỏ tick
  (v1 không tự reset cây con — tự reset âm thầm nguy hiểm hơn); (c) trôi ngày cuối tháng
  như quyết định 2.
- Rejected: sinh bản sao anh em (nặng clone cây/media/Liên kết chéo); lặp theo chu kỳ
  tuỳ chỉnh N; lịch nhắc lặp riêng ngoài gói due-reminders; tự tick/sinh bằng đồng hồ nền
  (chỉ người dùng tick mới lăn — nhất quán ADR 0045).

Reopen condition: PO sau thấy mất lịch sử kỳ cũ hoặc checklist con không reset gây phiền
trên mức nhẹ — khi đó mới xét sinh bản sao kèm reset cây con, trong ADR mới.

Status: accepted (PO decision). **Chưa triển khai** — PR này chỉ gồm ADR + GLOSSARY;
code (field `rpt`, `nextDue`, bộ chọn ở Ngăn chi tiết, badge, history kind) làm ở vé riêng.
