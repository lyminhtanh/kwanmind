# 0133 — Easy Read desktop topbar: one row, three zones; ON rare toggles into ⋯

Status: Accepted (audit A-desktop 2026-12-14, V1–V7). Amends ADR 0131 layout details; does not rewrite it.

## Decision

- **Both modes, desktop (≥721px): the topbar is exactly one row in three zones** — left: Thư viện + tiêu đề + Saved; centre: segmented Bản đồ/Dàn ý (`1fr auto 1fr` grid, segmented at the geometric centre); right: Trình bày + ⋯ (plus, in ON only, the Easy Read shortcut and the header Trợ lý button). This makes ADR 0131's OFF three-zone rule actually render (previously left/centre/right DOM items auto-placed into two grid rows).
- **ON desktop declutter:** the theme-quick (Tự động), Cloud and Lock-editing header buttons move into ⋯ (Display row, lock toggle, cloud status row — same handlers, ≥48px worded menu rows). Header keeps: Thư viện, segmented, Easy Read (badge), Trợ lý, Trình bày, ⋯. Narrow lock/cloud status chips are hidden on ON desktop (status lives on the ⋯ cloud row).
- **One Assistant entry (V3):** on ON desktop the floating guide FAB is hidden; the header guide button is the single visible entry. Mobile ON is unchanged (FAB pill, header button already hidden at narrow widths).
- **⋯ menu fit + anchor (V5/V6):** the popover keeps `max-height: min(100dvh-120px, 640px)` with internal scroll, now reachable in one open because the one-row topbar anchors it at the right edge; in OFF the Chế độ Dễ đọc row moves to the top of the "Xem màn hình" group.
- **Library panel (V7):** in OFF desktop the panel's redundant "× Close" button is hidden — close via the Library toggle/scrim only, per ADR 0131. Narrow screens keep the worded close button.

## Invariants (unchanged from ADR 0131)

Canvas/node rendering untouched; Gọn/Chi tiết/Đầy đủ style and behaviour untouched; desktop dock stays one row; ON buttons stay ≥48px with words (ADR 0011); no new state (`kwanmind.easyRead` only).

## Tests

`easyread-layout` and `desktop-labels` updated: OFF seg centred in one row; ON desktop header shows no theme/cloud/lock buttons and no FAB, guide button is the sole Assistant entry, rare toggles reachable in ⋯.
