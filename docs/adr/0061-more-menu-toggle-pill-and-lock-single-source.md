# Menu ⋯: pill On/Off cho toggle thật, Lock một nguồn trạng thái duy nhất

Status: accepted (PO decision ⋯-2; implemented). Nguồn: PO vòng ⋯-2, đối chiếu code thật `origin/main` (`src/components/mindmap-studio.tsx`, `src/lib/features/registry.ts`). Bổ sung ADR 0055 (và ADR 0060 về mật độ menu ⋯) (nhóm menu ⋯); không supersede.

## Context — sự thật trong code

1. **Ba dòng tính năng là toggle thật, không phải nhãn tĩnh**: hàng Focus timer / Topic read-aloud / Task due reminders trong ⋯ (`mindmap-studio.tsx:4473-4484`) có `aria-pressed` + `onClick={closeMore(); toggleFeature(...)}`. Bật = thêm vào `enabledFeatures`, persist, `loadFeature()` tải chunk động, và **tự mở panel của tính năng** (`toggleFeature`, dòng 3457: `if (ok) setPomodoroPanelOpen(true)` — áp cho cả 3, qua `buildFeaturePorts.ui.openPanel`). Nhưng giao diện chỉ là text `${title}: ${On|Off}` (`strings.ts:125,326`) — không switch, không pill, không dấu `›` phân biệt với hàng mở trang con ("Hiển thị ›", dòng ~4435). Người dùng không đoán được bấm vào là bật ngay, bật+mở panel, hay mở cấu hình.
2. **Lock editing trùng 3 chỗ, hai nhãn khác nhau cho cùng một hành động**: (a) nút Top Bar luôn hiện (`:4252-4262`, icon lock/unlock + nhãn "Lock editing"/"Locked", `aria-pressed`); (b) hàng trong ⋯ (`:4469-4471`, cùng gọi `toggleLock()`, nhãn đảo Lock↔Unlock); (c) chip trạng thái màn hẹp `.km-narrow-lockchip` (`:4237`) + banner cuối trang (`:5757`) chỉ để đọc. Khi đã khoá, Top Bar hiện **trạng thái** ("Locked") còn ⋯ hiện **hành động kế tiếp** ("Unlock editing") — cùng một nút `toggleLock` (`:1243-1257`, chỉ đảo `locked` của map hiện tại) nhưng hai cách đọc, gây thắc mắc "hai nút khác gì nhau".
3. Tính năng mặc định **Off hết** (registry: packages off by default), nên lần đầu mở ⋯ người dùng thấy cả ba dòng "…: Off" trông như mô tả tĩnh.

## Decision — bảng chốt PO

| # | Vấn đề | Chốt |
|---|---|---|
| 1 | Dạng hiển thị toggle thật | Hàng tính năng trong ⋯: **switch/pill On–Off tách bạch ở cuối hàng** (token sẵn có, ≥44px vùng chạm), nhãn trái giữ tên tính năng, **bỏ hậu tố text `: On`/`: Off`** trong nhãn hàng. Trạng thái đọc được bằng mắt (pill màu + chữ On/Off trong pill), không cần bấm thử. |
| 2 | Bấm vào đâu để bật | Toàn hàng là vùng bấm (như hiện nay), nhưng hành vi phải rõ: **bật = lưu + tải tính năng + mở panel của chính tính năng đó** (giữ hành vi `toggleFeature` hiện tại); **tắt = tắt ngay, không mở panel**. Hàng không có dấu `›`, không `aria-haspopup` — phân biệt với hàng mở trang con/panel ở quyết định 3. |
| 3 | Phân biệt 3 loại hàng trong ⋯ | (a) **Toggle**: pill On/Off cuối hàng, không `›`. (b) **Hành động chạy ngay** (Expand all, Find command ⌘K, Export…): không pill, không `›`. (c) **Mở trang con/panel**: dấu `›` cuối hàng + `aria-haspopup` (mẫu sẵn: "Hiển thị ›"). Mỗi hàng chỉ thuộc đúng một loại. |
| 4 | Lock: một chỗ hay hai chỗ | **Một nguồn điều khiển duy nhất: nút Top Bar.** Bỏ hàng Lock/Unlock khỏi ⋯ (trùng chức năng 100% với nút Top Bar, cùng `toggleLock`). Màn hẹp vẫn giữ chip trạng thái chỉ-đọc `.km-narrow-lockchip` (không phải nút điều khiển). |
| 5 | Nhãn Lock nhất quán | Nút Top Bar: nhãn luôn là **hành động kế tiếp** — chưa khoá: "Lock editing"; đã khoá: "Unlock editing" (như hàng ⋯ hiện tại), icon lock/unlock theo trạng thái, `aria-pressed` giữ nguyên. Bỏ nhãn trạng thái "Locked" trên chính nút điều khiển; trạng thái khoá đọc từ icon + pill/chip. |
| 6 | Đồng bộ trạng thái | Mọi hiển thị trạng thái khoá (Top Bar, chip màn hẹp, banner) đọc từ cùng một `locked` (`active.locked`) — hiện đã đúng, giữ nguyên; ticket chỉ xoá hàng ⋯ + đổi nhãn nút Top Bar. Không thêm nguồn trạng thái mới. |
| 7 | `aria` | Toggle tính năng: `role="switch"` + `aria-checked` trên pill cuối hàng (thay `aria-pressed` trên cả hàng menuitem), hàng vẫn bấm được toàn hàng. Lock: nút Top Bar giữ `aria-pressed`. Hàng mở trang con giữ `aria-haspopup="menu"`. |
| 8 | Thứ tự trong nhóm `This map` | Giữ nguyên thứ tự ADR 0055 (và ADR 0060 về mật độ menu ⋯), chỉ bỏ hàng Lock; ba toggle tính năng nằm cạnh nhau sau pill mới. Không thêm tính năng vào ⋯ trong ticket này. |

## Rationale

- Text `: Off` không mang tín hiệu affordance của switch; pill tách bạch biến trạng thái thành thứ nhìn thấy trước khi bấm — đúng câu hỏi của người dùng cuối.
- Bật tính năng là cài-đặt-một-lần (off by default, ADR 0027) chứ không phải lệnh dùng thường xuyên: một chỗ điều khiển (Top Bar cho Lock) là đủ; giữ hai chỗ chỉ tạo câu hỏi "khác gì nhau" mà không thêm khả năng nào.
- Gắn nhãn nút theo hành động kế tiếp (Lock→Unlock) đồng nhất với mọi nút/hàng hành động trong app; nhãn trạng thái tĩnh ("Locked") thuộc chip/banner chỉ-đọc, không thuộc nút bấm.

## Rejected

- Giữ Lock ở cả Top Bar lẫn ⋯ và chỉ đồng bộ nhãn: vẫn là hai cửa vào cho một toggle ít dùng; người mới đọc menu sẽ tưởng là hai chức năng khác nhau.
- Mở panel cấu hình riêng khi bấm dòng tính năng (thay vì bật ngay): thêm một bước cho hành động mặc định hiện nay (bật+mở panel đã chạy sẵn ở `toggleFeature:3457`); nếu sau này cần cấu hình sâu, thêm hàng riêng loại (c) có `›`.
- Chỉ thêm icon ⏻/✓ vào trước chữ On/Off mà không pill: vẫn đọc như nhãn câu, không rõ vùng bấm.

## Consequences (đã triển khai)

- `mindmap-studio.tsx`: bỏ hàng Lock trong ⋯ (`:4469-4471`); nút Top Bar (`:4252-4262`) nhãn theo hành động kế tiếp; ba hàng tính năng (`:4473-4484`) thêm pill switch cuối hàng (`role="switch"`, `aria-checked`), bỏ hậu tố `: On/: Off` khỏi nhãn; giữ `toggleFeature` + due-reminders tự ghi `localStorage` như hiện nay.
- `strings.ts`: thêm nhãn pill On/Off VI+EN nếu chưa có biến dùng chung (hiện dùng chung `pomodoroOn/pomodoroOff` cho cả 3 tính năng — giữ dùng chung, không nhân bản khoá).
- `globals.css`: pill theo token sẵn có (`--accent` khi On), không hardcode màu/giá trị thị giác ngoài token; vùng chạm ≥44px.
- E2E: mở ⋯ không thấy hàng Lock; nút Top Bar nhãn đảo Lock↔Unlock khi bấm; ba pill phản ánh đúng `enabledFeatures`; bấm pill/ hàng bật → panel tính năng mở, tắt → panel đóng.

## Amendment (2026-12-10, PO label fix — quyết định 3)

Invariant: the `›` of a type-(c) subpage row is rendered **only by JSX**, and must **never** be inside a `strings.ts` value. The string is also used as the dialog `aria-label` (`mindmap-studio.tsx` tools popover) and as the menuitem accessible name; a `›` in the string makes screen readers read it twice and pins tests to the wrong name. Hence `extraTools` is `Hẹn giờ • Nghe đọc • Nhắc hạn` / `Timer • Read aloud • Reminders` with no trailing `›`; the single visible `›` comes from the JSX `<span aria-hidden>›</span>`, like the `Hiển thị` row. `aria-haspopup="menu"` unchanged.
