# 0076 — NodePanel audit: floatbar anchored to selected topic, rail scroll fade, grouped menu, presentation dim

Status: accepted (audit C-nodepanel, Cao items 2/3/4/8/12)

- Floatbar (Child/Branch/…) anchors centred just above the selected Chủ đề
  (fallback just below), clamped to the visible stage — never beside the parent.
- Ngăn chi tiết already docks in grid layout on wide screens (pushes canvas,
  ADR 0063) and already opens with Định nghĩa; this change adds a bottom
  mask fade while more content sits below the fold.
- Icon-only pickers (Biểu tượng, Hình dạng) gain a visible text label under
  the glyph (title/aria-label kept); Nhãn màu already carried text.
- Menu ngữ cảnh groups gain separators (Tạo/Cấu trúc · Đánh dấu/Cấu trúc phụ ·
  Xoá); fine-pointer rows are 32px and the menu is capped to the viewport
  height with internal scroll, so it never leaves the screen.
- Chế độ trình bày: non-current Chủ đề dim to 25% opacity while the current
  Bước trình bày keeps the accent ring; Tổng quan (no current topic) undimmed.
