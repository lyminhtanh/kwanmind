# Empty-canvas right-click / long-press opens a two-item menu
Status: accepted (PO decision, implemented with this ADR)

## Context
ADR 0049 shipped the node/Library context menu and explicitly left empty canvas with no menu in v1. A PO walk then flagged that desktop users right-click empty canvas first to add a node and miss a beat, while double-click on empty canvas and the welcome line ("bấm đúp chỗ trống để thêm ý") already promise add-child there.

## Decision
- Right-click on empty canvas opens a two-item menu (`EmptyCanvasMenu`) at the cursor, viewport-clamped, rebuilt from the node menu's close/focus/keyboard mechanics: **Thêm Chủ đề con** and **Vừa khung** (the existing dock fit command).
- Thêm Chủ đề con has exactly the double-click-on-empty-canvas semantics: parent is the selected topic (root when nothing is selected); in free mode the child is placed at the touch point (canvas coordinates), in other modes no coordinates are passed and it behaves like the `＋ Con` button. It enters text editing immediately via `addChildAndEdit`.
- No "Dán" (paste) in v1: there is no node clipboard yet, so a paste item would promise an action with nothing to paste. Revisit as "Dán Chủ đề" when node copy exists. No sibling/select-all/deselect items either — those already live elsewhere.
- Mobile long-press on empty canvas uses the node thresholds: ≥500ms with ≤10px movement opens the menu and cancels the pending pan; moving past 10px first cancels the long-press and pans normally. Starting a two-finger pinch cancels the empty-canvas long-press timer, like the existing pinch branch cancels lasso/pan. Desktop right-click never conflicts with lasso (lasso is left-button only).
- Guards: no menu while text editing (native text menu wins), none during presentation; on a locked map the add item is hidden entirely (not shown disabled), leaving only Vừa khung. Shift+F10 on empty canvas keeps opening the selected node's menu — no separate keyboard path in v1.
- Close: Esc (focus returns to the stage), scrim/outside click, item click, pan/drag/lasso/zoom/scroll/resize/window blur — the same set as the node menu (ADR 0049).

## Consequences
One add-child action with two entry points (double-click, context menu); the node context menu (PR84/#84) is unchanged. A finger held still on empty canvas for >500ms opens the menu — the same accepted trade-off as node long-press.
