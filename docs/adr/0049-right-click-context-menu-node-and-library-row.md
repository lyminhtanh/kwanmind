# Right-click opens the existing per-row / per-node menu, at the cursor
Status: accepted (PO decision, implemented with this ADR)

## Context
There was no right-click menu anywhere: canvas commands lived only in the floatbar ⋯ (`mindmap-studio.tsx`), and Library commands only in each row's ⋯ (`LibraryPanel.tsx`). A cross-platform PO walk flagged this as missing desktop convention (§5.2).

## Decision
- Canvas: right-click / touch long-press (≥500ms, ≤10px slop, node and Library row) / Shift+F10 / Menu key open the **same command list as the floatbar ⋯**, extracted into one shared component (`NodeActionsMenu`), anchored at the cursor and clamped to the viewport. The floatbar ⋯ renders the same component anchored to the floatbar; on narrow screens the floatbar keeps its folded subset while the context menu always lists the full set (child, sibling, checkbox, collapse when applicable, multi, branch focus, icon, shape, crosslink, detail rail, delete). No Rename/Copy item — no such commands exist.
- Selection first: right-click selects the node before opening; a node already in a multi-selection keeps the multi-selection (desktop convention) and becomes the primary. Empty canvas: no menu in v1. The node currently being edited never opens it.
- Library: right-click / long-press / Shift+F10 open the row's existing ⋯ menu (`openMenuKey`, same items/conditions); it never opens the map or toggles the folder. The "Chưa vào thư mục" root row has no menu.
- Close: Esc (focus returns to the node/row; keyboard-open focuses the first item, ↑↓/Enter/Esc navigate), scrim click, item click, right-click again on the same target (toggle), right-click another target (switch), pan/drag/lasso/zoom/scroll/resize/window blur.
- Text inputs are never intercepted: `contextmenu` inside input/textarea/select/contentEditable always keeps the native text menu — this rule beats long-press too.
- Limits: a locked map still opens the menu with mutating items disabled; presentation has no menu; the outline (Dàn ý) is out of scope (waits for the inline-editing ADR).

## Consequences
One command list to maintain for two surfaces; mobile gains the full command set via long-press (the narrow floatbar only shows ＋/⊕/⋯).
