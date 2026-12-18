import assert from "node:assert/strict";
import test from "node:test";
import { COMMAND_SHORTCUTS, formatCommandShortcut } from "./command-shortcuts.ts";

test("command shortcuts use Command on Apple platforms", () => {
  assert.equal(formatCommandShortcut(COMMAND_SHORTCUTS.crosslink, "Macintosh; Intel Mac OS X"), "⌘+L");
  assert.equal(formatCommandShortcut(COMMAND_SHORTCUTS.redo, "iPhone"), "⌘+Shift+Z");
});

test("command shortcuts use Ctrl on other platforms without alternative chords", () => {
  assert.equal(formatCommandShortcut(COMMAND_SHORTCUTS.crosslink, "X11; Linux x86_64"), "Ctrl+L");
  assert.equal(formatCommandShortcut(COMMAND_SHORTCUTS.findReplace, "Windows NT 10.0"), "Ctrl+F");
  assert.equal(formatCommandShortcut(COMMAND_SHORTCUTS.undo, "Linux"), "Ctrl+Z");
  assert.doesNotMatch(formatCommandShortcut(COMMAND_SHORTCUTS.redo, "Linux"), /\//);
});

test("single-key menu and palette shortcuts share the same contract", () => {
  assert.equal(COMMAND_SHORTCUTS.edit, "F2");
  assert.equal(COMMAND_SHORTCUTS.delete, "Del");
  assert.equal(COMMAND_SHORTCUTS.child, "Tab");
  assert.equal(formatCommandShortcut(COMMAND_SHORTCUTS.edit, "Linux"), "F2");
});
