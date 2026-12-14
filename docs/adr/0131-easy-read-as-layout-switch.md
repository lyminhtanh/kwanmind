# 0131 — Easy Read as a two-mode layout switch

Status: Accepted (PO-E1..E6, 2026-12-14). Amends ADR 0066 and ADR 0123 as below; does not rewrite them.

## Decision

Easy Read is a layout switch backed by the single existing state `kwanmind.easyRead` and the single class `html.easy-read`. No new state.

- **ON (older users) = the layout that exists today, unchanged.** Every current easy-read rule stays: ≥48px controls, large floors, one language at a time, floating saved chip, worded Library button, mobile one-row dock (PO-M2/ADR 0123), pill Assistant FAB ≥48px on mobile and header guide button on desktop, gated minimap with its hint.
- **OFF (compact) = the compact chrome layout, translated to existing tokens:** topbar in three zones (left: icon-only Library toggle + ellipsis title + compact save state; centre: Bản đồ/Dàn ý segmented; right: only Trình bày and ⋯). The ⋯ menu carries Chế độ Dễ đọc (with Bật/Tắt badge), Tự động (opens the existing Display page), Khoá chỉnh sửa and Đồng bộ Mây (written status). Library is the same handler/scrim in both modes; OFF button is icon-only 40px with `aria-label` "Thư viện"; no redundant close button in the panel. Exactly one visible Assistant entry per layout/breakpoint (OFF: in the dock row; palette command unchanged). OFF mobile ≤720px dock wraps to two rows — detail segmented + Assistant pill (rightmost, unwrapped) over Undo/Redo/zoom/Fit — using the unchanged detail-button style. OFF desktop minimap is the existing gated card at top-right; ≤560px keeps the ADR 0104 shrink. Switching modes toggles only the class and persists the same key; Theme, stylesheet, view, zoom and in-progress drafts are never reset (a hidden second-language draft stays in the model). First switch to OFF shows a one-time hint (localStorage seen-flag). First installs default OFF as before; onboarding's first step gains a one-tap "Chữ lớn, dễ dễ đọc" choice that turns ON.

## Invariants

Canvas, nodes, connectors, colours and zoom behaviour are pixel-identical in both modes. The Gọn/Chi tiết/Đầy đủ buttons keep their existing style and behaviour. Desktop dock stays one row in both modes. No new colours outside existing tokens.

## Amendments reconciled

- ADR 0066: the always-visible header Easy Read shortcut now applies to ON; in OFF the switch lives in ⋯ (it is the layout switch itself), compensated by the onboarding one-tap choice and the one-time OFF hint.
- ADR 0123: PO-M2 one-row mobile dock now governs ON; the two-row mobile dock governs OFF only. ADR 0123's kept points (read-aloud in ⋯ per ADR 0077, minimap ≤560px per ADR 0104, Easy Read pill hidden in narrow header) are untouched in ON.

Parked: flipping the first-install default to ON (waits for the user); OFF-caption permanence on small maps (re-measure after ship).
