export const COMMAND_SHORTCUTS = {
  child: "Tab",
  sibling: "Enter",
  edit: "F2",
  delete: "Del",
  copy: "Mod+C",
  pasteSibling: "Mod+V",
  pasteChild: "Mod+Shift+V",
  crosslink: "Mod+L",
  branchFocus: "F",
  findReplace: "Mod+F",
  undo: "Mod+Z",
  redo: "Mod+Shift+Z",
  palette: "Mod+K",
} as const;

export function formatCommandShortcut(shortcut: string, platform: string): string {
  const mac = /Mac|iPhone|iPad|iPod/i.test(platform);
  return shortcut
    .split("+")
    .map((part) => part === "Mod" ? (mac ? "⌘" : "Ctrl") : part)
    .join("+");
}
