# 0134 — One bottom owner on mobile: detail sheet yields/dock hides (amends ADR 0130/0131 layering)

- Status: Accepted
- Amends: ADR 0130 (card fit) layering only; ADR 0131 layout switch untouched.
  Audit: `audit-easyread-layout-2026-12-14/C-surfaces/report.md` items 1, 2, 5, 8, 9, 12 (+6, 7, 14).

## Decision

1. **Detail sheet owns the mobile bottom edge alone.** While the Ngăn chi tiết
   sheet is open at ≤899px, the dock, onboarding card/bar and saved chip are
   hidden (CSS `:has(.km-wrap.rail-open)`, mirroring the existing floatbar/
   guide-fab yield), and the sheet sits at `env(safe-area-inset-bottom)`
   instead of floating above the dock. Its last rows are therefore never
   under the dock and reachable by scroll to the safe-area padding.
2. **Recent changes never auto-covers the sheet and its Đóng is pinned.**
   The once-per-version auto-show defers while the sheet is shown; the dialog
   is a flex column whose body scrolls internally with the worded Đóng
   `flex: none` below it, capped by `100dvh` minus safe areas — Đóng is
   always fully tappable (extends ADR 0130 §2's pinned-footer rule).
3. **Narrow header keeps Bản đồ/Dàn ý whole.** OFF ≤720px uses explicit grid
   areas — [Thư viện][map name ellipsis][right] over a centred segmented
   row; ON ≤480px wraps the segmented control to its own full row and yields
   the theme quick button to ⋯. Map name ellipsis is intentional; control
   labels are never clipped.
4. **Node menu parity incl. root.** The per-node menu (floatbar ⋯ and canvas
   context menu, ADR 0049) gains **Sửa chữ** (edit topic text) for every
   node; the root Chủ đề additionally keeps **Mở Ngăn chi tiết** — delete
   stays absent for the root, which cannot be deleted.
5. **Present-mode dimming keeps text readable.** Out-of-step nodes dim to
   opacity 0.8 (ancestors 0.9) instead of 0.25, so the primary label stays
   ≥7:1 against the canvas on light presets; the steps still read by the
   current node emphasis.
6. Small same-file fixes: present-bar notes toggle is one merged label
   ("Ghi chú · Bật/Tắt"); the blocked Nhánh tiếp theo button shows its reason
   ("Đã ở nhánh cuối") inline under its label; outline row actions keep
   their own surface over the selected-row tint.

## Verified, unchanged

- **Item 10 (panel on select):** no ADR/GLOSSARY rule auto-opens Ngăn chi
  tiết on selection; selection shows the floatbar whose ⋯ menu and the dock
  detail button open it under the stored `railOpen` preference. Auto-opening
  on every select would override that preference and fight ADR 0131 OFF
  declutter — kept as designed (evidence: screenshots in the PR).
- **Item 13 (outline hint):** smart hints already auto-retire after 6s
  (`useHints` timer, GLOSSARY Gợi ý tại chỗ) and the outline reserves
  `--km-toast-clear` scroll padding — the audit photo caught the hint inside
  its 6s window. Unchanged.
- **Item 4 (palette highlight):** highlight starts at the first item (top of
  list); the mid-list highlight in the photo is mouse hover. Unchanged
  (Enter-to-run-first behaviour preserved).
