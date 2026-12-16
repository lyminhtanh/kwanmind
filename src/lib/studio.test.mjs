import assert from "node:assert/strict";
import { test } from "node:test";
import {childrenOf, getTopic} from "./tree.ts";
import {isCollapsedOnlyChange, setCollapsed, setText} from "./mindmap.ts";
import {parseMindmap} from "./parse.ts";
import {
  addChildSession,
  addSiblingSession,
  applyDrop,
  applyLassoSelect,
  applyPointerSelect,
  beginDefinitionEdit,
  beginEditSession,
  clearLinkFrom,
  commitAndAddChildSession,
  cancelEditSession,
  commitAndAddSiblingSession,
  commitAndIndentSession,
  commitAndOutdentSession,
  commitMap,
  countFindReplaceSession,
  createSession,
  deleteSelectedSession,
  endDefinitionEdit,
  finishEditSession,
  isImeComposing,
  normalizeEditDraft,
  pickTopic,
  redoSession,
  replaceAllSession,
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

test("new topics open with the sample text selected; existing topics open at the end", () => {
  const child = addChildSession(session(), 1, "vi");
  assert.equal(child.editDraft, "Ý mới");
  assert.equal(child.editSelectAll, true);
  const sibling = addSiblingSession(session(), 2, "vi");
  assert.equal(sibling.editDraft, "Ý mới");
  assert.equal(sibling.editSelectAll, true);
  const existing = beginEditSession(session(), 2, "vi");
  assert.equal(existing.editing, 2);
  assert.equal(existing.sel, 2);
  assert.equal(existing.editDraft, "A");
  assert.equal(existing.editSelectAll, false);
  assert.equal(beginEditSession(session(), 999, "vi").editing, null);
});

test("Enter and Tab while editing commit the draft and open the new topic as one undo step", () => {
  let s = { ...session(), editing: 2, editDraft: "A đã sửa", sel: 2, multi: [2] };
  s = commitAndAddSiblingSession(s, "vi");
  assert.equal(getTopic(s.map, 2).text.vi, "A đã sửa");
  assert.equal(getTopic(s.map, s.editing).parent, 1);
  assert.equal(s.editDraft, "Ý mới");
  assert.equal(s.editSelectAll, true);
  assert.equal(s.undoStack.length, 1);
  const undone = undoSession(s);
  assert.equal(getTopic(undone.map, 2).text.vi, "A");
  assert.equal(getTopic(undone.map, 5), undefined);

  let c = { ...session(), editing: 2, editDraft: "A con", sel: 2, multi: [2] };
  c = commitAndAddChildSession(c, "vi");
  assert.equal(getTopic(c.map, 2).text.vi, "A con");
  assert.equal(getTopic(c.map, c.editing).parent, 2);
  assert.equal(c.editSelectAll, true);
  assert.equal(c.undoStack.length, 1);
});

test("Enter while editing the root only commits and exits", () => {
  let s = { ...session(), editing: 1, editDraft: "Gốc mới", sel: 1, multi: [1] };
  s = commitAndAddSiblingSession(s, "vi");
  assert.equal(s.editing, null);
  assert.equal(getTopic(s.map, 1).text.vi, "Gốc mới");
  assert.equal(s.undoStack.length, 1);
});

test("finishing twice creates a single undo entry; unchanged drafts create none", () => {
  let s = { ...session(), editing: 2, editDraft: "A mới" };
  s = finishEditSession(s, "vi");
  s = finishEditSession(s, "vi");
  assert.equal(s.undoStack.length, 1);
  let same = { ...session(), editing: 2, editDraft: "A" };
  same = finishEditSession(same, "vi");
  assert.equal(same.undoStack.length, 0);
});

test("edit drafts fold line breaks to one space and IME states are detected", () => {
  assert.equal(normalizeEditDraft("một\nhai\r\nba\r"), "một hai ba ");
  assert.equal(setEditDraft(session(), "a\nb").editDraft, "a b");
  assert.equal(isImeComposing({ isComposing: true }), true);
  assert.equal(isImeComposing({ keyCode: 229 }), true);
  assert.equal(isImeComposing({ isComposing: false, keyCode: 13 }), false);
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

test("ADR0072: cancelEditSession discards draft (Esc), no undo entry", () => {
  let s = { ...session(), editing: 2, editDraft: "A đổi" };
  s = cancelEditSession(s);
  assert.equal(s.editing, null);
  assert.equal(getTopic(s.map, 2).text.vi, "A");
  assert.equal(s.undoStack.length, 0);
});

test("ADR0072: Tab while editing indents under preceding sibling; no preceding sibling = commit only", () => {
  let s = { ...session(), editing: 4, editDraft: "B mới", sel: 4, multi: [4] };
  s = commitAndIndentSession(s, "vi");
  assert.equal(getTopic(s.map, 4).text.vi, "B mới");
  assert.equal(getTopic(s.map, 4).parent, 2);
  assert.equal(s.editing, 4);
  let first = { ...session(), editing: 2, editDraft: "A mới", sel: 2, multi: [2] };
  first = commitAndIndentSession(first, "vi");
  assert.equal(getTopic(first.map, 2).text.vi, "A mới");
  assert.equal(getTopic(first.map, 2).parent, 1);
  assert.equal(first.editing, 2);
});

test("ADR0072: Shift+Tab while editing outdents; at root level is commit-only no-op", () => {
  let s = { ...session(), editing: 3, editDraft: "A1 mới", sel: 3, multi: [3] };
  s = commitAndOutdentSession(s, "vi");
  assert.equal(getTopic(s.map, 3).text.vi, "A1 mới");
  assert.equal(getTopic(s.map, 3).parent, 1);
  assert.equal(s.editing, 3);
  let top = { ...session(), editing: 2, editDraft: "A mới", sel: 2, multi: [2] };
  top = commitAndOutdentSession(top, "vi");
  assert.equal(getTopic(top.map, 2).parent, 1);
  assert.equal(top.editing, 2);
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

test("applyDrop in topdown mode uses auto semantics (studio passes free:false for topdown)", () => {
  const s = session();
  // Multi-topic drop on empty space snaps back — never a free move.
  const snapped = applyDrop(s, { ids: [2, 4], targetId: null, dx: 30, dy: 40, free: false });
  assert.equal(snapped, s);
  // Drop on a topic re-parents as one undoable step, exactly like Auto layout.
  const reparented = applyDrop(pickTopic(s, 4), { ids: [4], targetId: 2, dx: 0, dy: 0, free: false });
  assert.equal(getTopic(reparented.map, 4).parent, 2);
  assert.equal(reparented.undoStack.length, 1);
  // Single-topic drop on empty space reorders among siblings.
  const moved = applyDrop(s, { ids: [4], targetId: null, dx: 0, dy: 0, free: false, reorderBeforeId: 2 });
  assert.deepEqual(childrenOf(moved.map, 1).map((c) => c.id), [4, 2]);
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

const frSession = () => {
  let base = session().map;
  base = setText(base, 1, "vi", "Gốc đường");
  base = setText(base, 2, "vi", "Đường A");
  base = setText(base, 3, "vi", "Đường A1");
  return createSession(base);
};

test("replaceAllSession is one undo step and keeps selection, multi and linkFrom", () => {
  let s = frSession();
  s = pickTopic(s, 2);
  s = toggleLinkFrom(s);
  assert.deepEqual(countFindReplaceSession(s, "vi", "duong", "đoạn", false), {
    occurrences: 3,
    topics: 3,
    skipped: 0,
  });
  const { session: next, stats } = replaceAllSession(s, "vi", "duong", "đoạn", false);
  assert.deepEqual(stats, { occurrences: 3, topics: 3, skipped: 0 });
  assert.equal(next.undoStack.length, 1);
  assert.equal(next.sel, 2);
  assert.deepEqual(next.multi, [2]);
  assert.equal(next.linkFrom, 2);
  assert.equal(getTopic(next.map, 1).text.vi, "Gốc đoạn");
  assert.equal(getTopic(next.map, 3).text.vi, "đoạn A1");
  const undone = undoSession(next);
  assert.equal(getTopic(undone.map, 2).text.vi, "Đường A");
  assert.equal(getTopic(redoSession(undone).map, 2).text.vi, "đoạn A");
});

test("replaceAllSession excludes the topic being edited and reports it skipped", () => {
  let s = frSession();
  s = beginEditSession(s, 3, "vi");
  assert.deepEqual(countFindReplaceSession(s, "vi", "duong", "đoạn", false), {
    occurrences: 2,
    topics: 2,
    skipped: 1,
  });
  const { session: next, stats } = replaceAllSession(s, "vi", "duong", "đoạn", false);
  assert.deepEqual(stats, { occurrences: 2, topics: 2, skipped: 1 });
  assert.equal(getTopic(next.map, 3).text.vi, "Đường A1");
  assert.equal(next.editing, 3);
  assert.equal(next.editDraft, "Đường A1");
});

test("replaceAllSession skips topics that would become empty and spends no undo on no match", () => {
  let base = session().map;
  base = setText(base, 2, "vi", "Đường");
  base = setText(base, 3, "vi", "Đường A1");
  const s = createSession(base);
  const { session: next, stats } = replaceAllSession(s, "vi", "duong", "", false);
  assert.deepEqual(stats, { occurrences: 1, topics: 1, skipped: 1 });
  assert.equal(getTopic(next.map, 2).text.vi, "Đường");
  assert.equal(getTopic(next.map, 3).text.vi, "A1");
  const none = replaceAllSession(s, "vi", "zzzz", "x", false);
  assert.equal(none.session, s);
  assert.deepEqual(none.stats, { occurrences: 0, topics: 0, skipped: 0 });
});

test("locked session has no find-and-replace path: no preview, no commit", () => {
  const s = createSession(frSession().map, true);
  assert.deepEqual(countFindReplaceSession(s, "vi", "duong", "đoạn", false), {
    occurrences: 0,
    topics: 0,
    skipped: 0,
  });
  const { session: next, stats } = replaceAllSession(s, "vi", "duong", "đoạn", false);
  assert.equal(next, s);
  assert.deepEqual(stats, { occurrences: 0, topics: 0, skipped: 0 });
});

test("applyLassoSelect picks boxes touching the rect, in preorder; sel is first hit", () => {
  const s = session();
  const boxes = [
    { id: 1, x: 0, y: 0, w: 100, h: 40 },
    { id: 2, x: 200, y: 0, w: 100, h: 40 },
    { id: 3, x: 200, y: 100, w: 100, h: 40 },
    { id: 4, x: 500, y: 500, w: 100, h: 40 },
  ];
  const next = applyLassoSelect(s, { x: 180, y: -10, w: 200, h: 130 }, boxes, false);
  assert.deepEqual(next.multi, [2, 3]);
  assert.equal(next.sel, 2);
  assert.equal(next.undoStack.length, s.undoStack.length);
});

test("applyLassoSelect normalizes a reversed rect and counts partial overlap", () => {
  const boxes = [{ id: 2, x: 200, y: 0, w: 100, h: 40 }];
  const next = applyLassoSelect(session(), { x: 290, y: 35, w: -100, h: -20 }, boxes, false);
  assert.deepEqual(next.multi, [2]);
});

test("applyLassoSelect on an empty frame keeps the current selection", () => {
  const s = pickTopic(session(), 4);
  const next = applyLassoSelect(s, { x: 900, y: 900, w: 50, h: 50 }, [{ id: 2, x: 0, y: 0, w: 10, h: 10 }], false);
  assert.equal(next, s);
});

test("applyLassoSelect additive unions with multi, preorder and deduped", () => {
  const s = pickTopic(session(), 4);
  const boxes = [
    { id: 2, x: 0, y: 0, w: 100, h: 40 },
    { id: 3, x: 0, y: 100, w: 100, h: 40 },
    { id: 4, x: 0, y: 200, w: 100, h: 40 },
  ];
  const next = applyLassoSelect(s, { x: -5, y: -5, w: 120, h: 130 }, boxes, true);
  assert.deepEqual(next.multi, [2, 3, 4]);
  assert.equal(next.sel, 2);
});

import { diffHistoryLabel, diffHistoryCounts, historyTimeline, jumpToSession, serializeHistory, applyStoredHistory, historyCapStatus, trimHistory, HISTORY_MAX_STEPS } from "./studio.ts";
test("ADR0041 timeline labels, jump, locked, serialize roundtrip+cap", () => {
  let s = session();
  s = commitMap(s, setText(s.map, 2, "vi", "A đổi"), 1000);
  assert.equal(historyTimeline(s).length, 2);
  assert.equal(historyTimeline(s)[1].kind, "text");
  assert.equal(historyTimeline(s)[1].beforeText, "A");
  assert.equal(historyTimeline(s)[1].afterText, "A đổi");
  assert.equal(historyTimeline(s)[1].at, 1000);
  const back = jumpToSession(s, 0);
  assert.equal(back.redoStack.length, 1);
  assert.equal(jumpToSession(back, 1).map.nodes.find(n=>n.id===2).text.vi, "A đổi");
  const lockedRes = jumpToSession({ ...s, locked: true }, 0);
  assert.equal(lockedRes.map, s.map);
  assert.equal(diffHistoryLabel(s.map, s.map).kind, "changed");
  const restored = applyStoredHistory(session(), serializeHistory(s));
  assert.equal(restored.undoStack.length, 1);
  assert.equal(jumpToSession(restored,0).map.nodes.find(n=>n.id===2).text.vi, "A");
})
test("diffHistoryLabel counts every change type in one step, not just the first", () => {
  const base = session();
  const withTopic = (m, patch) => ({ ...m, nodes: m.nodes.map((n) => patch(n) ?? n) });
  // 2 def edits + 1 icon + 1 text in a single step
  let next = withTopic(base.map, (n) => {
    if (n.id === 1) return { ...n, def: { vi: "d1" } };
    return null;
  });
  next = { ...next, nodes: [...next.nodes, { ...next.nodes[1], id: 99, def: { vi: "d2" }, icon: "star" }] };
  next = withTopic(next, (n) => n.id === 2 ? { ...n, text: { vi: "B đổi" } } : null);
  const d = diffHistoryLabel(base.map, next);
  assert.equal(d.counts.def, 1);
  assert.equal(d.counts.added, 1);
  assert.equal(d.counts.text, 1);
  assert.equal(d.counts.icon, undefined); // added node counts as added, not also icon
  assert.equal(d.kind, "changed");
  const tl = historyTimeline(commitMap(base, next, 2000));
  assert.deepEqual(tl[1].counts, d.counts);
});
test("diffHistoryLabel single-type field changes: due/done/url/shape/color/def", () => {
  const base = session();
  const one = (patch) => ({ ...base.map, nodes: base.map.nodes.map((n) => n.id === 2 ? { ...n, ...patch } : n) });
  assert.equal(diffHistoryLabel(base.map, one({ due: "2026-12-31" })).counts.due, 1);
  assert.equal(diffHistoryLabel(base.map, one({ done: true })).counts.done, 1);
  assert.equal(diffHistoryLabel(base.map, one({ url: "https://example.com" })).counts.url, 1);
  assert.equal(diffHistoryLabel(base.map, one({ shape: "pill" })).counts.shape, 1);
  assert.equal(diffHistoryLabel(base.map, one({ color: "mint" })).counts.color, 1);
  assert.equal(diffHistoryLabel(base.map, one({ def: { vi: "x" } })).counts.def, 1);
  assert.equal(diffHistoryLabel(base.map, one({ icon: "flag" })).counts.icon, 1);
  assert.equal(diffHistoryLabel(base.map, one({ parent: 0 })).counts.moved, 1);
});
;

test("ADR0041 amend cap status, trim, RAM cap 120", () => {
  let s = session();
  for (let i = 0; i < 50; i++) s = commitMap(s, setText(s.map, 2, "vi", `s${i}`), 1000 + i);
  const st = historyCapStatus(s, 1000);
  assert.equal(st.near, true); assert.equal(st.atCap, false); assert.equal(st.steps, 50);
  assert.equal(historyCapStatus(s, 4_000_000).near, true);
  const trimmed = trimHistory(s);
  assert.equal(trimmed.undoStack.length, 30); assert.equal(trimmed.map, s.map); assert.equal(trimmed.redoStack.length, 0);
  assert.equal(historyCapStatus(trimmed, 1000).near, false);
  let big = { ...session(), historyRamCap: 120 };
  for (let i = 0; i < 80; i++) big = commitMap(big, setText(big.map, 2, "vi", `b${i}`), 2000 + i);
  assert.equal(big.undoStack.length, 80);
  assert.equal(serializeHistory(big).undo.length, HISTORY_MAX_STEPS);
});

import { flushActive, mutateLibrary, renameEntry, addEntry, trashEntry, createFolder, switchActiveEntry, toggleActiveLock } from "./library-flush.ts";
import { activeEntry } from "./mindmap.ts";

function flushLib() {
  const m = session().map;
  const other = setText(m, 2, "vi", "Khác");
  return {
    lib: { entries: [
      { id: "a", name: "A", updatedAt: 100, state: m, folderId: null },
      { id: "b", name: "B", updatedAt: 200, state: other, folderId: null },
    ], activeId: "a", folders: [] },
    map: setText(m, 2, "vi", "A đang sửa"),
  };
}

test("ADR0149 flush-before-mutate: rename keeps in-flight edit, updatedAt un-bumped", () => {
  const { lib, map } = flushLib();
  const ctx = { lib, map, activeUpdatedAt: 100 };
  const next = renameEntry(ctx, "b", "B mới");
  const a = next.entries.find((e) => e.id === "a");
  assert.equal(a.state, map); // in-flight edit flushed, not lost
  assert.equal(a.updatedAt, 100); // default rule: stored updatedAt
  assert.equal(next.entries.find((e) => e.id === "b").name, "B mới");
  assert.equal(lib.entries.find((e) => e.id === "a").state.nodes.find((n) => n.id === 2).text.vi, "A");
});

test("ADR0149 explicit now bumps the flush timestamp; addEntry flushes first", () => {
  const { lib, map } = flushLib();
  const ctx = { lib, map, activeUpdatedAt: 100 };
  const next = addEntry(ctx, { id: "c", name: "C", updatedAt: 300, state: map, folderId: null }, { updatedAt: 999 });
  assert.equal(next.entries.find((e) => e.id === "a").updatedAt, 999);
  assert.equal(next.entries.find((e) => e.id === "a").state, map);
  assert.equal(next.activeId, "c");
  assert.equal(flushActive(ctx, { updatedAt: 42 }).entries[0].updatedAt, 42);
  assert.deepEqual(mutateLibrary(ctx, (l) => l), flushActive(ctx));
});

test("ADR0149 trashEntry updatedAt rule: active->now, other->stored; blank floor", () => {
  const { lib, map } = flushLib();
  const ctx = { lib, map, activeUpdatedAt: 100 };
  const trashedOther = trashEntry(ctx, "b", 500);
  assert.equal(trashedOther.entries.find((e) => e.id === "a").updatedAt, 100);
  assert.equal(trashedOther.entries.find((e) => e.id === "a").state, map);
  assert.equal(trashedOther.entries.find((e) => e.id === "b").trashedAt, 500);
  const trashedActive = trashEntry(ctx, "a", 500);
  assert.equal(trashedActive.entries.find((e) => e.id === "a").updatedAt, 500);
  // Deleting the only live entry adds the blank via the seam.
  const solo = { lib: { entries: [{ id: "a", name: "A", updatedAt: 100, state: map, folderId: null }], activeId: "a", folders: [] }, map, activeUpdatedAt: 100 };
  const floored = trashEntry(solo, "a", 500, (now) => ({ id: "blank", name: "new", updatedAt: now, state: map, folderId: null }));
  assert.equal(floored.entries.find((e) => e.id === "a").trashedAt, 500);
  assert.ok(floored.entries.some((e) => e.id === "blank"));
});

test("ADR0149 switch/toggle/folder go through the same flush", () => {
  const { lib, map } = flushLib();
  const ctx = { lib, map, activeUpdatedAt: 100 };
  const switched = switchActiveEntry(ctx, "b");
  assert.equal(switched.activeId, "b");
  assert.equal(switched.entries.find((e) => e.id === "a").state, map);
  const locked = toggleActiveLock(ctx);
  assert.equal(locked.entries.find((e) => e.id === "a").locked, true);
  assert.equal(locked.entries.find((e) => e.id === "a").state, map);
  assert.equal(createFolder(ctx, "f1", "Thư mục").folders[0].name, "Thư mục");
  assert.equal(activeEntry(switched).id, "b");
});
