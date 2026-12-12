# 0111 — Left Library panel audit fixes (2026-12-12 panel audit A)

## Context
Panel audit A (IBM Carbon lens, live site) scored the left Thư viện panel 5/10:
the header Thư viện button lost its label on narrow screens (and clipped in a
user screenshot), the mobile panel left a confusing canvas sliver, the trash
toggle and the × close sat side-by-side icon-only, create buttons wrapped
raggedly, colour-filter pills ate a quarter of the panel, the sort selection
was invisible, map cards were oversized, and the ⋯ / folder / empty states
were unexplained.

## Decision
- Header Thư viện button keeps a visible label at every breakpoint
  (`flex: none`, never clipped): full "Mở/Đóng Thư viện" on wide screens,
  short "Thư viện" at ≤640px; `aria-label`/`aria-expanded` keep the full verb.
  This restores ADR 0058's narrow-header rule (label always shown ≤480px),
  which the icon-only media query had contradicted.
- On narrow screens the panel is full-width (100vw below the topbar, ADR 0076
  unchanged: below topbar, pushes canvas on ≥901px); no canvas sliver. The
  scrim outside carries the accessible name "Chạm ngoài panel để đóng".
- Panel header separates the danger-adjacent actions: Thùng rác toggle shows
  the word "Thùng rác"; Close shows "× Đóng" (PO-O5: no bare ×). Per-map
  delete stays in the ⋯ menu and its confirm (soft-delete to Trash) is unchanged.
- Create actions form a fixed 2-column grid on all breakpoints.
- Colour filter collapses behind a "Lọc" toggle (expanded automatically when
  a colour is active, and the toggle names the active colour + count).
- Sort is a segmented control: the selected pill is accent-filled/bold with
  `aria-pressed`, ≥48px targets.
- Map rows: name wraps to 2 lines inside the card with full-name tooltip,
  "Đang mở" badge kept. The ⋯ button's accessible name is
  "Xem thêm: Hành động cho Bản đồ {name}: Đổi tên, Chuyển Thư mục, Xóa…".
- Collapsed folder preview lists up to 2 maps plus a labelled
  "Xem thêm {n} Bản đồ" button that expands — never a bare "+n".
- Search keeps its clear button; placeholder shortened to "Tìm Bản đồ…".
- Empty states: empty library shows "Chưa có Bản đồ nào" + hint + primary
  "+ Bản đồ mới"; a no-hit search offers "Xóa tìm kiếm".

## Consequences
- e2e locators updated, none removed: mobile-narrow drawer/label assertions,
  placeholder strings, template-pick scroll assertion (panel content now fits
  differently), library ⋯ accessible names now carry the action list.
