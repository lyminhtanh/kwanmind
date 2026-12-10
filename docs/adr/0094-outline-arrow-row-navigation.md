# 0094. Outline rows move selection with ArrowUp/ArrowDown when not editing

Status: Accepted (EU vòng 5 · luồng 3 · điểm 1 PO, 2026-12-10). Amends the Dàn ý entry of `GLOSSARY.md` and the ADR 0072 key contract (`src/lib/key-contract.ts`).

## Context

`OutlineView` row spans (`src/components/studio/OutlineView.tsx`, the non-editing `topicSpan` branch) handled only F2/Enter. A keyboard user focused on a Dàn ý row had no way to move to the neighbouring row without tabbing through every control in between or clicking each row.

## Decision

1. **ArrowDown/ArrowUp on a focused, non-editing outline row move selection and focus to the adjacent displayed row.** "Displayed" is taken in DOM order from the rendered row spans (`[data-outline-row]`), so rows hidden by a collapsed ancestor, the detail cap, the only-unfinished filter, or a search query are simply absent and skipped — no second filtering logic is duplicated in the key handler.
2. **No wrap.** At the first row ArrowUp does nothing; at the last row ArrowDown does nothing. The key is still consumed (`preventDefault`) so the panel does not scroll away.
3. **Reuse the host's selection path.** The move calls the existing `onSelect(id)` prop (the same callback row clicks and F2 use) and then focuses the target row's span. No parallel selection state is introduced; `selectedId` keeps flowing from the host as before, including in search mode (where click activates `onResultJump` but arrow movement only selects, like F2's select-then-edit without the edit).
4. **Editing is untouched.** The handler lives only on the non-editing span, so while a draft input is open ArrowUp/Down keep their caret behaviour. Enter/F2 (start edit), Tab/Esc (editing input) semantics are unchanged.
5. **Key contract.** Two rows are added to `KEY_CONTRACT` (`arrow-down-outline`, `arrow-up-outline`, `state: "not-editing"`, `surface: "outline"`), so Shortcuts/guide wording stays generated from the single table per ADR 0072.

## Consequences

- Keyboard-only users can walk the whole Dàn ý with arrows and edit any stop with F2/Enter, matching linear-list expectations.
- DOM-order navigation automatically respects every current filter/cap/search rendering without new parameters on `OutlineView`.
- In search mode an arrow move selects + focuses but does not jump the canvas (that stays the row click/`onResultJump` and the ⤢ button), avoiding a camera jump on every keypress.
