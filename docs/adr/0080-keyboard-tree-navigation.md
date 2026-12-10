# Keyboard tree navigation on the canvas

Status: accepted, implemented (feat/kbd-nav, 2026-12-10). Complements
ADR 0072 (editing keys unchanged: Enter/F2 while not editing still add
sibling / start editing).

## Decision

When not editing text and focus is on the canvas (Map view), arrow keys
move the selection through the tree (`treeNavTarget` in
`src/lib/mindmap.ts`, unit-tested in `mindmap.test.mjs`):

| Key | Target |
|---|---|
| `ArrowRight` | first child |
| `ArrowLeft` | parent |
| `ArrowUp` / `ArrowDown` | previous / next sibling |

No wrap at edges; leaf/root/missing target keeps the current selection.
Modifiers (Ctrl/⌘/Alt) pass through to existing shortcuts. Selection
changes go through `pickTopic`, so multi-selection resets as with a click.
