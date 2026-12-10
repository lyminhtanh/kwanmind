# Easy Read one-tap header shortcut; screen leaf floor 14px, export stays 12px

Status: accepted (PO decision; amends ADR 0061 and ADR 0011's toggle surface). Nguồn: PO Kwanmind lối tắt “Chế độ dễ đọc” + sàn chữ Leaf, đối chiếu feedback ảo #18 và `origin/main`.

## Decision

1. **Header shortcut, always visible**: one-tap “Dễ đọc” button in the header (Top Bar, beside cloud/lock status buttons), in every context (Map, Outline, narrow). It calls the same `setEasyRead` handler and the same persisted key `kwanmind.easyRead` as the Hiển thị page — no new state. Floating toolbar and narrow dock are rejected as primary locations: the floatbar hides in Outline/edit/presentation, and the ≤480px dock is already two full rows (ADR 0055).
2. **State by words, not colour alone**: the shortcut and the Hiển thị row both carry a pill with text “Bật ✓”/“Tắt” (EN “On ✓”/“Off”), touch target ≥48px (`--control-min`), `aria-pressed` unchanged. This fixes feedback #18 §6 (Hiển thị row had no On/Off pill).
3. **Screen leaf floor 14px, screen branch 16px**: `--text-node-leaf: 0.875rem` (was 0.75rem/12px), new `--text-node-branch: 1rem` for branch/root on screen, keeping the 2px Root→Branch→Leaf hierarchy. Auto-layout width measurement follows the screen sizes: leaf keeps 7px/char (`AUTO_NODE_CHAR_W`), branch/root use 8px/char (`AUTO_NODE_CHAR_W_BRANCH`) in `nodeSizeFor`.
4. **Export parity exception (amends ADR 0061)**: PNG/PDF keep leaf 12px (`LEAF_FONT_SIZE`) and branch 14px (`NODE_FONT_SIZE`). Parity now covers node *roles* (root/branch/leaf derived from tree structure, hull default), not leaf font size between screen and print. Rationale: print density differs from a phone screen, where 12px cannot be enlarged. Do not “fix” this parity back.
5. **Easy-read floor unchanged**: leaf ≥16px × text-scale in Easy Read (`globals.css`), branch/root 18px × text-scale (ADR 0011/0061). The 14px floor is the *off* state. ADR 0042 contrast gate (≥7:1) still applies to leaf text at both sizes; leaf colour must not be softened.

6. **No duplicate label in Hiển thị**: the `km-lb` heading repeating "Chế độ dễ đọc" directly above the Easy Read toggle row is removed; the row itself carries the full label + pill. The header shortcut (decision 1) is the single primary surface — no second copy at the top of the ⋯ menu. The Hiển thị row stays as the secondary surface with the same handler/key. (The similar `branchHull` duplication is out of scope here.)
7. **"Other buttons are in ⋯" hint, narrow + Easy Read only**: when Easy Read is on AND the viewport is ≤480px (where CSS hides Tập trung/Khóa/Mây/Trình chiếu/Hướng dẫn from the header), a short non-tooltip line "Các nút khác nằm trong ⋯" (EN "Other buttons are in ⋯") appears under the header beside ⋯. It never shows on wide screens (nothing hidden there) nor with Easy Read off. Truth condition: every header button hidden at ≤480px must be reachable from ⋯ — Focus, Presentation, Guide, Cloud already were; Lock was not ("Lock only in top bar"), so a Lock menuitem (same `toggleLock`, label switches lock/unlock) was added to ⋯ at ≤480px before the hint shipped.

## Consequences

- No map data/file format change (ADR 0003 untouched); presentation tokens + one button only.
- E2E pins: shortcut visible in header incl. Outline; one tap toggles `html.easy-read`; pill reads Bật/Tắt as text; measured screen leaf = 14px, branch = 16px, export leaf constant = 12px; header does not overflow at 360px.
- Fallback if 16px branch proves too wide in auto layout: leaf 14px + branch 14px distinguished by weight — only with a further ADR amendment recorded before changing.
