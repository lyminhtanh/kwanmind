# 0049 — Outline row actions show short visible labels; rename allowed while filtered

Status: accepted (PO chốt, implemented with this ADR). Amends ADR 0048-outline-inline-editing-core interaction contract rows "Thêm con/cùng cấp không bàn phím" and "Tìm kiếm / lọc". Note: origin/main carries two files numbered 0048 (`0048-dock-header-status-labels.md` and `0048-outline-inline-editing-core.md`) — recorded here, not renumbered in this PR.

## Decisions

1. **Row actions only on the selected/editing row, but with visible short text** — `⤢ Bản đồ`, `＋ Con`, `＋ Cùng cấp`, `↪ Thụt`, `↩ Lùi` (EN: `Map`, `Child`, `Sibling`, `Indent`, `Outdent`). Showing five buttons on every row would flood the outline; on the focused row the text costs nothing and matches the canvas floatbar (`Con`/`Cùng cấp`) and dock labels (ADR 0048 dock/header). Touch: selecting the row makes the labelled buttons appear at once, no hover needed. The drag grip shows `⋮⋮ Kéo` on the active row.
2. **Glyphs `▶`/`◀`/`⊕` removed from outline rows.** `▶`/`◀` mean expand/collapse in FreeMind and every other outline tool — the strongest wrong habit collision; `⊕` is an unreadable maths symbol. `↪`/`↩` suggest a level change, and `＋` is shared with `＋ Con`/`＋ Cùng cấp` on the canvas.
3. **`title` and `aria-label` keep the full phrases** ("Thêm Chủ đề con", "Thụt cấp", "Tới Bản đồ"…): short visible text for sighted users, full announcement for screen readers and desktop hover. Buttons stay `<button type="button">` with `disabled` where inapplicable.
4. **No long-press for row actions in this round.** The selected row already shows tappable labelled buttons; long-press would collide with double-tap-to-edit (400ms) and touch scrolling, and is reserved for the future context menu (one gesture, one meaning).
5. **Filtered modes (search, only-unfinished): rename allowed, structural ops forbidden.** Rename by id via `setText` through the host `commit()` is safe on a flat filtered list (double-click/F2/Enter/second tap to edit, Enter finishes — no new sibling, Tab/Shift+Tab are no-ops). Add/indent/outdent/drag need true neighbours, which a flat filtered list does not have, so they stay hidden/off. Banner: "Đang lọc — sửa chữ được; tắt lọc để thêm/thụt/kéo" (EN equivalent in `strings.ts`). Colour soft-dim filtering is unchanged (full editing).

## Consequences

- `OutlineView` gains optional short-label props (`jumpShort`, `addChildShort`, `addSiblingShort`, `indentShort`, `outdentShort`, `dragShort`) wired from `strings.ts` (VI+EN) by the host; `canRename` is split from structural `canEdit`.
- Search results now render the editable topic span and the (jump-only) row buttons instead of a plain jump span.
- `Shortcuts.tsx` touch hints updated to the new button names.
