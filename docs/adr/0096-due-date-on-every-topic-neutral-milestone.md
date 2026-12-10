# ADR 0096 — Mở Hạn cho mọi Chủ đề dưới dạng mốc ngày trung tính (amend ADR 0045 + 0085)

## Quyết định

PO EU vòng 6 luồng 13 điểm 5: phân quyền muốn đặt Hạn cho một Chủ đề thường (không phải Việc)
— mốc kiểu "chương này phải xong trước ngày X", "sinh nhật/kỷ niệm", "giai đoạn đến ngày Y".
Điều kiện mở lại của bản amend ADR 0045 ("PO round vẫn phàn nàn plain topic has no due date
trên mức mild-surprise") đã tới. **Mở Hạn cho mọi Chủ đề, nhưng giữ nguyên ngữ nghĩa Việc:**
Hạn trên Chủ đề thường là **mốc ngày trung tính**, không phải hạn-Việc.

## Bằng chứng trong code hiện tại (file:dòng tại origin/main khi viết ADR này)

- `src/lib/mindmap.ts:2464` serialize chỉ ghi `due` khi `n.done !== null` — Hạn đặt (hay nhập)
  trên Chủ đề thường bị bỏ âm thầm khi lưu File.
- `src/lib/mindmap.ts:1363-1369` `dueStatus`: Chủ đề thường (`done === null`) luôn `"none"`;
  chỉ Việc chưa tick mới có `overdue/today/upcoming`, Việc đã tick có `done`.
- `src/components/studio/strings.ts:133` (VI) / `:349` (EN): `dueNonTaskNote` "Chuyển thành
  Việc để đặt hạn" / "Convert to task to set a due date", `dueMakeTask`, `dueTitle` "Nhắc hạn
  Việc" / "Task due reminders" — toàn bộ ngôn ngữ Hạn hiện gắn với Việc.
- `src/components/studio/NotePanel.tsx:326-372` nhóm hạn (nhãn `km-due-label`, quick-pick
  Hôm nay/Ngày mai/+7/Cuối tuần, ô lịch, Lưu hạn/Xoá hạn theo ADR 0085) chỉ hiện khi có
  `onDueChange`; `:373-384` Chủ đề thường không-gốc chỉ thấy dòng giải thích + công tắc
  "Đánh dấu là Việc", Chủ đề gốc không thấy gì.
- `src/components/studio/OutlineView.tsx:122-124` badge hạn chỉ vẽ khi `n.done !== null && n.due`
  (icon+text, không màu-đơn-độc theo ADR 0045).
- `src/features/due-reminders/engine.ts:6-27` banner chỉ đếm từ `map.tasks` (Việc):
  `listDueTasks`/`summariseDue` lọc `overdue|today` qua `dueStatus` — Chủ đề thường không lọt.
- Lọc "Chỉ việc chưa xong" (`src/lib/mindmap.ts:978`, nhãn `strings.ts:9`): chỉ Chủ đề có
  checkbox chưa tick (`done !== null && !done`).
- Sắp xếp "Theo Hạn" (`compareDue`, `mindmap.ts:1376-1381`) xếp qua `dueStatus`:
  overdue → today → upcoming → none, rồi theo ngày.
- AI-paste: `public/prompts/kwanmind-map/SKILL.md:33`, `public/prompts/prompt-en.txt:10`,
  `public/prompts/prompt-vi.txt:10` đều cho phép `due (YYYY-MM-DD)` trên **bất kỳ** Chủ đề
  nào AI tạo — nhưng serialize hiện tại loại bỏ nó ở Chủ đề thường: AI vừa tạo xong là mất
  Hạn không báo. Parse nhập (`mindmap.ts:2385-2386`) giữ `due` hợp lệ mọi Chủ đề và chỉ báo
  `skippedDueDates` khi ngày hỏng. OPML hiện không mang trường `due` (không có trong
  `src/lib/opml.ts`) — ngoài phạm vi ADR này, giữ nguyên.

## Hệ quả bắt buộc cho PR triển khai (không làm trong PR ADR này)

1. **Ngăn chi tiết**: mọi Chủ đề thường (gồm cả Chủ đề gốc — gốc cũng là Chủ đề, người dùng
   đặt mốc cho cả Bản đồ) thấy cùng nhóm hạn như Việc: quick-pick + ô lịch + Lưu hạn/Xoá hạn
   (ADR 0085 nguyên vẹn). Xoá dòng `dueNonTaskNote`/`dueMakeTask`/`dueNonTaskHasDue` và công
   tắc chuyển-Việc trong ngữ cảnh Hạn (công tắc Việc tự nó ở nơi khác không đổi). Nhãn nhóm
   giữ "Hạn"; dòng phụ chú cho Chủ đề thường nói rõ đây là mốc ngày, không nhắc như Việc
   (vd "Mốc ngày của Chủ đề này — không phải việc cần tick"). Chuyển Việc→Chủ đề thường
   **không còn** mất Hạn (hệ quả của (2)), nên cảnh báo cũ hết cần.
2. **File/serialize**: bỏ điều kiện `done !== null` ở `mindmap.ts:2464` — `due` hợp lệ ghi
   cho mọi Chủ đề. Tương thích ngược: File cũ không có gì đổi; File có `due` trên Chủ đề
   thường (từ AI-paste/app khác) giờ sống sót qua vòng lưu thay vì bị cắt. Sao chép Chủ đề
   (`topic-clipboard.ts:118` hiện chỉ giữ `due` khi `done !== null`) nới tương ứng.
3. **`dueStatus`**: tách hai trục. Việc giữ nguyên 4 trạng thái
   (`none/overdue/today/upcoming/done`). Chủ đề thường có Hạn: trạng thái trung tính theo
   ngày — chưa tới "Còn N ngày"/"Hôm nay" đọc như mốc, đã qua hiện ngày đã qua dạng trung
   tính (vd "Mốc {date}"); **tuyệt đối không** dùng chữ "Quá hạn" hay cảnh báo ⚠ cho Chủ đề
   thường, và không bao giờ "Đã xong" (không có checkbox để xong). Lý do giữ từ amend
   ADR 0045: Chủ đề thường không tick được để xoá trạng thái xấu — hạn-Việc mới tự lành
   khi tick.
4. **Badge Dàn ý** (`OutlineView.tsx:122`): bỏ cổng `done !== null`; Chủ đề thường có Hạn
   hiện badge text-trung-tính kèm ngày (icon+text như cũ, không màu-đơn-độc, có `aria-label`).
   Việc giữ badge Quá hạn/Hôm nay/Còn-Ngày/Đã xong nguyên vẹn.
5. **Lọc "Chỉ việc chưa xong" giữ nguyên Việc-only** (`mindmap.ts:978`): tên lọc đã nói rõ
   "việc"; Chủ đề thường có mốc **không** lọt vào đây (nếu lọt, người dùng tick-xong-hết sẽ
   vẫn thấy hàng dài mốc đã qua — đúng phàn nàn amend ADR 0045 đã tránh).
6. **"Theo Hạn" (`compareDue`)**: Chủ đề thường có Hạn vào hàng mốc trung tính xếp sau Việc
   overdue/today/upcoming nhưng trước "không hạn", trong hàng xếp theo ngày tăng dần; mốc
   đã qua của Chủ đề thường không chen lên đầu như Việc quá hạn. Cần test khoá thứ tự này.
7. **Nhắc hạn (gói lazy `due-reminders`) giữ Việc-only**: `map.tasks`, banner, tiêu đề
   "Nhắc hạn Việc" không đổi; Chủ đề thường có mốc không đếm vào "N việc quá hạn".
   Mốc-đã-qua trên Chủ đề thường chỉ là chữ trung tính trên badge/panel, không banner.
   (Muốn nhắc mốc Chủ đề thường sau này là ADR riêng.)
8. **Việc lặp (ADR 0095)**: `rpt` vẫn chỉ trên Việc có Hạn — mở Hạn cho Chủ đề thường
   không mở lặp. Việc→Chủ đề thường giữ `due`, mất hiệu lực `rpt` cùng lúc mất checkbox.
9. **AI-paste/OPML**: prompt giữ nguyên (đã đúng từ trước một cách tình cờ — giờ implementation
   khớp prompt); OPML không đổi. `skippedDueDates` khi nhập vẫn báo ngày hỏng như cũ.
10. **Glossary**: PR triển khai cập nhật mục **Hạn** (bỏ "sets for a Việc", ghi hai ngữ
    nghĩa Việc/mốc) và **Quá hạn** (giữ Việc-only); mục **Ngăn chi tiết** bỏ câu
    "Chuyển thành Việc để đặt hạn".

## Bị bác bỏ

- **Mở Hạn kèm Quá hạn cho mọi Chủ đề** (trạng thái xấu không tick-xoá được — amend ADR 0045
  đã bác, lý do còn nguyên).
- **Giữ nguyên Việc-only** (phương án A của amend ADR 0045): đã hết hạn dùng — EU vòng 6
  luồng 13 điểm 5 vẫn phàn nàn sau khi dòng giải thích + công tắc shipped; và AI-paste hiện
  âm thầm mất Hạn trên Chủ đề thường là mất dữ liệu không báo, không biện minh được bằng
  "chưa phải Việc".
- **Trường mốc riêng (`milestone`) song song `due`** (option C của amend ADR 0045): hai
  trường ngày cùng một Chủ đề là hai khái niệm người dùng không phân biệt nổi ở ô lịch;
  một trường `due` + ngữ nghĩa suy từ checkbox rẻ hơn và khớp AI-paste đang dùng.

## Hệ quả

Người dùng đặt mốc ngày lên Chủ đề thường/Chương/Nhánh mà không bị ép gắn checkbox; Hạn
AI-paste tạo sống sót qua lưu File; Việc không đổi một byte ngữ nghĩa nào (badge, lọc,
banner, lặp). Rủi ro: Bản đồ cũ mở ra có thể hiện badge mốc trung tính trên Chủ đề thường
từng nhập từ ngoài — chấp nhận được, đó là dữ liệu người dùng thật trước đây bị giấu.
