# First-open welcome line (ADR 0049)

## Behavior
- First open on a device: one line on the canvas (`.km-welcome`), no modal/tour/banner; never auto-hides (unlike 6s smart hints, ADR 0008).
- Text (VI locked): "Xin chào! Đây là Bản mẫu — sửa thoải mái, có Hoàn tác. Bấm vào ô chữ để sửa · bấm đúp chỗ trống để thêm ý." EN mirrored.
- Buttons (word buttons, ≥48px; text ≥17px regardless of Chế độ dễ đọc):
  - "Vẽ bản đồ đầu tiên" → opens Trợ lý (setup card stays behind its collapsed entry); marks welcome `acted`.
  - "Bắt đầu từ mẫu" → opens Thư viện; shown only when `TEMPLATE_INDEX.length > 0` (templates shipped via ADR 0046/PR #81) — never a dead button.
  - "Đã hiểu" / "×" → marks `dismissed`.
- Auto-mark `acted` when the person edits a Chủ đề, adds a child, starts the Trợ lý first-map flow, or creates/opens their own Bản đồ (incl. from template).
- While visible it is the only active hint: smart-hint candidates are suppressed entirely (no 6s timers burn hint counts).
- Shown only in Bản đồ view, never in Chế độ tập trung / trình bày. Seen state: `localStorage` `kwanmind.welcome.v1` = `{seen, at}`, device-local, never synced or written into a File bản đồ; once seen it never reappears on that device.
- Trợ giúp → "Hiện lại gợi ý" clears hint flags AND this key, so the welcome can be brought back on request.

## Verification
- Unit: `src/lib/welcome.test.mjs` (parse/seen/corrupt cases).
- E2E: welcome visible on first load with both buttons and ≥48px targets; smart hint absent while welcome open; "Đã hiểu" dismisses and persists across reload; editing a topic marks acted and persists.
