# Spec — Detail rail groups (ADR 0050, amended by ADR 0051)

## Goal
Ngăn chi tiết (`NotePanel`) shows everyday content first and display-only decoration behind one disclosure, so a non-tech user can tell what changes the Bản đồ from what only changes its appearance.

## Order in the panel
1. Header (crumbs, Đọc Chủ đề, Đóng) — always.
2. Định nghĩa (+ language buttons when >1 language) — always, first.
3. Mức select + hintLevel line — always.
4. Hạn date input + Xoá hạn — always.
5. **Mở rộng thêm** disclosure (collapsed by default): Biểu tượng → Hình dạng → Nhãn màu → Ảnh trong node → File đính kèm → Liên kết ngoài.
6. Dàn ý jump list — always, below.

## Rules
- Disclosure button: visible text label, min-height 48px (label may wrap, never ellipsis), `aria-expanded`, `aria-controls`. When collapsed the label lists the available items inside (`Mở rộng thêm: Biểu tượng, …` / `Show more: …`, glossary-locked labels, only items available for this Chủ đề — root has no Biểu tượng); when expanded it shrinks to `Mở rộng thêm`/`Show more`.
- Header shows `Đã có: …` summary (existing locked labels) when the topic already has icon/shape/colour/image/attachment/external link; it never auto-expands, and is a separate meaning ("already set on this topic") from the collapsed capability list ("what is inside"). No `Đã có:` when nothing is set.
- Expanded state persists in `localStorage` (`kwanmind.railMore`), device-local only, applies to every topic; fresh device defaults collapsed. Never in `MapState`/map file.
- Mobile bottom-sheet: identical grouping; group expands inline in the sheet, grip behaviour unchanged.
- Field conditions (root has no Biểu tượng, locked disables) unchanged. No model/picker/date/TTS changes.

## Strings (VI+EN, `strings.ts`)
`moreLabel` (Mở rộng thêm / Show more), `moreHint`, `moreHas` with `{parts}`, `moreInside` with `{parts}` (ADR 0051).

## Acceptance
`e2e/rail-groups.spec.ts`: fresh device = collapsed + Định nghĩa visible before the toggle; toggle shows decoration at ≥48px with `aria-expanded=true`; reload remembers; existing decoration appears in the header summary; collapsed label lists available items (incl. Biểu tượng for non-root) with no `Đã có:` when unset, open label shrinks, hint mentions device-local memory (ADR 0051).
