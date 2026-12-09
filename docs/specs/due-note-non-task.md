# Due note on plain topics (ADR 0045 amend, PO phương án A)

## Behavior
- Chọn Chủ đề thường (không phải Root, `done === null`): Ngăn chi tiết hiện một dòng giải thích thay vì ẩn hẳn nhóm Hạn: "Chủ đề này chưa phải Việc — đánh dấu Việc (checkbox) để gắn Hạn." + nút "Đánh dấu là Việc" (thực hiện đúng hành động tick checkbox hiện có).
- Nếu node đang có `due` trong bộ nhớ (vd import từ app khác): dòng cảnh báo nói hạn chỉ được lưu khi là Việc; bấm "Đánh dấu là Việc" giữ lại hạn đó.
- Root: không hiện dòng này. Việc (`done !== null`): nhóm Hạn như cũ.

## Không đổi
- Serialize chỉ ghi `due` khi là Việc; `dueStatus` của Chủ đề thường vẫn `"none"`; badge, filter Việc-chưa-xong, reminder port `map.tasks` không đổi.
- Parse/import không đổi: due trên Chủ đề thường được giữ trong bộ nhớ, mất khi serialize lại nếu chưa thành Việc — hành vi được khoá bằng unit test trong `src/lib/due.test.mjs`.

## Kiểm chứng
- Unit: `src/lib/due.test.mjs` (parse-kept / serialize-dropped / make-task-preserves).
- E2E: `e2e/rail-groups.spec.ts` — "due note: plain topic explains hạn + make-task reveals the due group".
- Strings VI/EN cùng cập nhật trong `src/components/studio/strings.ts`.
