# Detail rail grouped by frequency: content always visible, decoration behind "Mở rộng thêm"
Status: accepted (PO decision; implemented with this ADR)

## Context
Virtual end-user round 4 (older, non-tech; `/home/lmt/.kiro/crew/subagents/61362263ae3f38f7/result.txt` §4, on `origin/main` `dbe16ad`) found the Ngăn chi tiết (`NotePanel`) shows everything at once: Mức, Biểu tượng, Hình dạng, Nhãn màu, Hạn, Liên kết ngoài, Ảnh trong node, File đính kèm, then Định nghĩa last. She could not tell what changes the Bản đồ vs only its display, feared changing Hình dạng/Nhãn màu would delete the Chủ đề, and struggled with the browser date picker. The everyday content (Định nghĩa) is literally the last field in the panel.

## Decision

### Groups and order (in `NotePanel`, top to bottom)

| # | Group | Fields | Visibility |
|---|-------|--------|------------|
| 1 | Header (unchanged) | Đường Chủ đề (crumbs), `Đọc Chủ đề` (TTS), Đóng ngăn chi tiết | Always |
| 2 | Nội dung chính | **Định nghĩa** (textarea) + nút ngôn ngữ when >1 lang | Always, first field |
| 3 | Mức (1 đến 3) | Level select + `hintLevel` trấn an ("không đổi nội dung Bản đồ") | Always |
| 4 | Hạn | Date input + Xoá hạn | Always |
| 5 | **Mở rộng thêm** (collapsed disclosure, label by text, ≥48px) | Biểu tượng → Hình dạng → Nhãn màu → Ảnh trong node → File đính kèm → Liên kết ngoài | Collapsed by default |
| 6 | Dàn ý (outline aside) | Hàng Chủ đề con, bấm để tới | Always, below (unchanged) |

Rationale: Định nghĩa/Hạn are what the user came to write/check; Mức controls what is shown. Biểu tượng/Hình dạng/Nhãn màu are display-only decoration; ảnh/đính kèm/liên kết ngoài are occasional, one-off attachments — none belongs in the first screenful.

### Collapsed group must not hide existing data
- When the Chủ đề already has any of: biểu tượng, hình dạng khác mặc định, nhãn màu, ảnh, ≥1 file đính kèm, liên kết ngoài — the collapsed header shows a one-line summary of what is set (e.g. "Mở rộng thêm · Đã có: Biểu tượng, Ảnh, Liên kết ngoài"), using existing locked labels. It does **not** auto-expand: silent reordering would re-clutter the panel the user just learned.
- Fields inside keep their current conditions (root Chủ đề: no Biểu tượng; `locked`: disabled) — grouping changes order/visibility only, never availability.

### Fear/clarity notes (copy, both dictionaries in `strings.ts`)
- Group 5 header carries a sub-line: decoration/attachment changes do not delete the Chủ đề ("Chỉ đổi cách hiện Chủ đề — không xoá Chủ đề"). Reuse existing trấn-an wording style (`hintLevel`, `levelDetailNote`); do not invent synonyms (GLOSSARY-locked terms).
- Hạn stays a native date input in v1 (no custom calendar — that is a separate ticket if round 5 still flags it), but it sits in the always-visible group with its Xoá hạn button ≥48px.

### Persistence (device-local, like the rail itself)
- Expanded/collapsed state of "Mở rộng thêm" is stored in `localStorage` under a new key alongside `RAIL_KEY`/`RAIL_WIDTH_KEY` (`mindmap-studio.tsx`), same pattern: read on mount, write on toggle. It is **not** part of `MapState`, not written into the Bản đồ file, and applies to every Chủ đề on this device (not per-topic, not per-map).
- Default on a fresh device/browser: **collapsed**.

### Mobile bottom-sheet
- On narrow screens the rail is already a bottom sheet (`sheetHandle`/grip drag, `sheetHeightCss`). Grouping is identical inside the sheet: header + Định nghĩa + Mức + Hạn visible at the sheet's collapsed stop; "Mở rộng thêm" expands **inline within the sheet** (sheet content scrolls, grip/header stay pinned and reachable) — never a second sheet, never navigation away. The grip keeps its current drag/tap behaviour; expanding the group must not fight the grip's `gripMovedRef` guard.
- Toggle button ≥48px tall, text label (not icon-only), `aria-expanded` reflecting state.

### Out of scope
- No change to data model, file format, pickers (`IconPicker`, `ShapePicker`, `TopicColorPicker`), date input type, or TTS. Menu ⋯ / context-menu duplicates of icon/shape stay as they are (ADR 0049).
- Implementation: `NotePanel.tsx` reorders the fields and wraps the decoration group in the disclosure; `strings.ts` adds `moreLabel`/`moreHint`/`moreHas` in VI+EN. `e2e/rail-groups.spec.ts` checks a fresh device defaults collapsed, existing data is summarised in the header without auto-expanding, and a toggled device remembers across reload.

## Consequences
- First screenful of the rail = the three things a non-tech user edits daily; Định nghĩa moves from last to first.
- Decoration fear is addressed by grouping + one trấn-an line, rather than by removing features.
- Cost: one disclosure component, one localStorage key, two new strings (VI+EN); existing-value summary needs a small derived list from already-loaded props — no new state in `MapState`.
