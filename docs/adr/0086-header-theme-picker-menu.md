# ADR 0086: Header theme picker opens a menu instead of cycling

Status: Accepted. Amends ADR 0077 decision 3 (header theme quick-toggle).

## Decision

The header Gam màu button no longer cycles Tự động → Sáng → Tối → Tương phản on each tap (an accidental tap silently changed the theme). Tapping it opens a small menu listing all four modes, with the current mode marked; choosing one applies it and closes the menu. Clicking the scrim or pressing Escape closes the menu without changing the theme. The underlying theme mechanism (`applyTheme`, storage key, pre-paint init script) and the full picker on the Display page of ⋯ are unchanged; only the choice path changes.

## Consequences

A mis-tap on the header button now only opens a menu instead of silently flipping the theme; a deliberate pick goes straight to the wanted mode in the same number of taps as cycling to an adjacent mode, and fewer than cycling across the wrap.
