import assert from "node:assert/strict";
import { test } from "node:test";
import { childrenOf, getTopic, isCollapsedOnlyChange, parseMindmap, setCollapsed, setText } from "./mindmap.ts";
import {
  addChildSession,
  addSiblingSession,
  applyDrop,
  applyPointerSelect,
  beginDefinitionEdit,
  clearLinkFrom,
  commitMap,
  createSession,
  deleteSelectedSession,
  endDefinitionEdit,
  finishEditSession,
  pickTopic,
  redoSession,
  setDefinitionDraft,
  setEditDraft,
  splitTopicSession,
  toggleLinkFrom,
  undoSession,
} from "./studio.ts";

const file = {
  langs: ["vi"],
  root: {
    t: { vi: "Gốc" },
    d: { vi: "định nghĩa gốc" },
    l: 1,
    c: [
      {
        t: { vi: "A" },
        d: { vi: "a" },
        l: 1,
        c: [{ t: { vi: "A1" }, d: { vi: "a1" }, l: 2 }],
      },
      { t: { vi: "B" }, d: { vi: "b" }, l: 1 },
    ],
  },
};
// ids: root=1, A=2, A1=3, B=4
const session = () => createSession(parseMindmap(file));

test("createSession selects the root with empty history", () => {
  const s = session();
  assert.equal(s.sel, 1);
  assert.deepEqual(s.multi, [1]);
  assert.equal(s.editing, null);
  assert.equal(s.undoStack.length, 0);
});

test("commitMap snapshots once; undo and redo round-trip", () => {
  let s = session();
  s = commitMap(s, setText(s.map, 2, "vi", "A2"));
  assert.equal(getTopic(s.map, 2).text.vi, "A2");
  assert.equal(s.undoStack.length, 1);
  s = undoSession(s);
  assert.equal(getTopic(s.map, 2).text.vi, "A");
  assert.equal(s.redoStack.length, 1);
  s = redoSession(s);
  assert.equal(getTopic(s.map, 2).text.vi, "A2");
  // A fresh commit clears the redo stack.
  s = undoSession(s);
  s = commitMap(s, setText(s.map, 2, "vi", "A3"));
  assert.equal(s.redoStack.length, 0);
  // No-op commit does not snapshot.
  assert.equal(commitMap(s, s.map), s);
});

test("pointer selection: single, branch, and toggle-off drag ids", () => {
  let s = session();
  let r = applyPointerSelect(s, 2, "branch");
  assert.deepEqual(r.ids, [2, 3]);
  assert.deepEqual(r.session.multi, [2, 3]);

  s = pickTopic(session(), 4);
  r = applyPointerSelect(s, 2, "toggle");
  assert.deepEqual(r.ids, [4, 2]);
  // Toggling 2 back off leaves [4]; drag carries the clicked topic alone.
  r = applyPointerSelect(r.session, 2, "toggle");
  assert.deepEqual(r.session.multi, [4]);
  assert.deepEqual(r.ids, [2]);
});

test("deleteSelectedSession falls back to the parent and clears link mode", () => {
  let s = session();
  s = { ...s, multi: [3], sel: 3, linkFrom: 1 };
  s = deleteSelectedSession(s);
  assert.equal(getTopic(s.map, 3), undefined);
  assert.equal(s.sel, 2);
  assert.deepEqual(s.multi, [2]);
  assert.equal(s.linkFrom, null);
  // Root alone cannot be deleted.
  const only = pickTopic(session(), 1);
  assert.equal(deleteSelectedSession(only), only);
});

test("add child enters editing; root has no sibling", () => {
  let s = addChildSession(session(), 1, "vi");
  assert.equal(s.editing, 5);
  assert.equal(s.sel, 5);
  assert.equal(getTopic(s.map, 5).parent, 1);
  assert.equal(addSiblingSession(session(), 1, "vi").sel, 1);
});

test("finishEditSession commits trimmed text; unchanged text only exits", () => {
  let s = { ...session(), editing: 2, editDraft: "  A mới  " };
  s = finishEditSession(s, "vi");
  assert.equal(getTopic(s.map, 2).text.vi, "A mới");
  assert.equal(s.editing, null);
  assert.equal(s.undoStack.length, 1);

  let same = { ...session(), editing: 2, editDraft: "A" };
  same = finishEditSession(same, "vi");
  assert.equal(same.editing, null);
  assert.equal(same.undoStack.length, 0);
});

test("splitTopicSession keeps the left text and edits the new sibling", () => {
  let s = { ...session(), editing: 2, editDraft: "A phần hai" };
  s = splitTopicSession(s, "vi", 2);
  assert.equal(getTopic(s.map, 2).text.vi, "A");
  assert.equal(s.editing, 5);
  assert.equal(s.editDraft, "phần hai");
  assert.equal(getTopic(s.map, 5).parent, 1);
  assert.equal(getTopic(s.map, 5).text.vi, "phần hai");
  assert.equal(s.undoStack.length, 1);
});

test("definition editing snapshots once on focus, however long the typing", () => {
  let s = pickTopic(session(), 2);
  s = beginDefinitionEdit(s);
  s = beginDefinitionEdit(s);
  assert.equal(s.undoStack.length, 1);
  s = setDefinitionDraft(s, "vi", "đa");
  s = setDefinitionDraft(s, "vi", "đáp");
  assert.equal(s.undoStack.length, 1);
  assert.equal(getTopic(s.map, 2).def.vi, "đáp");
  s = endDefinitionEdit(s);
  s = undoSession(s);
  assert.equal(getTopic(s.map, 2).def.vi, "a");
});

test("applyDrop re-parents onto the target as one undoable step", () => {
  let s = pickTopic(session(), 4);
  s = applyDrop(s, { ids: [4], targetId: 2, dx: 0, dy: 0, free: false });
  assert.equal(getTopic(s.map, 4).parent, 2);
  assert.equal(s.undoStack.length, 1);
  s = undoSession(s);
  assert.equal(getTopic(s.map, 4).parent, 1);
});

test("applyDrop moves in free-form and snaps back in auto layout", () => {
  const s = session();
  const moved = applyDrop(s, { ids: [2], targetId: null, dx: 10, dy: 20, free: true });
  const before = getTopic(s.map, 2);
  const after = getTopic(moved.map, 2);
  assert.equal(after.x, before.x + 10);
  assert.equal(after.y, before.y + 20);
  const snapped = applyDrop(s, { ids: [2, 4], targetId: null, dx: 10, dy: 20, free: false });
  assert.equal(snapped, s);
});

test("applyDrop reorders a single topic in auto layout, no undo when unchanged", () => {
  const s = session();
  const moved = applyDrop(s, {
    ids: [4],
    targetId: null,
    dx: 0,
    dy: -100,
    free: false,
    reorderBeforeId: 2,
  });
  assert.deepEqual(childrenOf(moved.map, 1).map((c) => c.id), [4, 2]);
  assert.equal(moved.undoStack.length, 1);
  const same = applyDrop(moved, {
    ids: [4],
    targetId: null,
    dx: 0,
    dy: 0,
    free: false,
    reorderBeforeId: 2,
  });
  assert.equal(same, moved);
  const multi = applyDrop(s, {
    ids: [2, 4],
    targetId: null,
    dx: 0,
    dy: -50,
    free: false,
    reorderBeforeId: 2,
  });
  assert.equal(multi, s);
});

test("link mode toggles from selection and clears", () => {
  let s = pickTopic(session(), 2);
  s = toggleLinkFrom(s);
  assert.equal(s.linkFrom, 2);
  s = clearLinkFrom(s);
  assert.equal(s.linkFrom, null);
  assert.equal(clearLinkFrom(s), s);
  assert.equal(setEditDraft(s, "x").editDraft, "x");
});

test("isCollapsedOnlyChange distinguishes view-only collapse toggles from content edits", () => {
  const base = session().map;
  assert.equal(isCollapsedOnlyChange(base, base), true);
  assert.equal(isCollapsedOnlyChange(base, setCollapsed(base, 2, true)), true);
  assert.equal(isCollapsedOnlyChange(base, setText(base, 2, "en", "changed")), false);
});

test("locked session refuses content commits but allows collapse-only commits", () => {
  const lockedSession = { ...createSession(session().map), locked: true };
  const textNext = setText(lockedSession.map, 2, "en", "changed");
  assert.equal(commitMap(lockedSession, textNext), lockedSession);
  const collapsedNext = setCollapsed(lockedSession.map, 2, true);
  const after = commitMap(lockedSession, collapsedNext);
  assert.notEqual(after, lockedSession);
  assert.equal(getTopic(after.map, 2).collapsed, true);
  assert.equal(after.undoStack.length, 1);
});
