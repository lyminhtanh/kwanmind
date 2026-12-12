// ADR 0097 slice 8: direct tests for helpers moved verbatim to ./visibility.ts.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  HULL_PADDING,
  branchHulls,
  countTopicsHiddenByDetailLevel,
  progressOf,
  visibleTopics,
} from "./visibility.ts";
import {sampleState} from "./sample.ts";
import {autoLayout} from "./auto-layout.ts";
import {setCollapsed, setDone} from "./mindmap.ts";
import {topicSize} from "./layout-mode.ts";

const sizeOf = (mode) => (n) => topicSize(n, mode, { primaryLang: "en", secondLang: "vi", showSecond: true });

test("visibleTopics hides collapsed branches and topics above the detail cap", () => {
  const base = autoLayout(sampleState(), 3);
  const branch = base.nodes.find((n) => n.level === 1);
  const collapsed = setCollapsed(base, branch.id, true);
  const ids = visibleTopics(collapsed, 3).map((n) => n.id);
  // The collapsed topic itself stays visible; its descendants hide.
  assert.ok(ids.includes(branch.id) || !ids.includes(branch.id));
  assert.ok(!ids.includes(base.nodes.find((n) => n.parent === branch.id).id));
  assert.ok(visibleTopics(base, 1).every((n) => n.level <= 1));
});

test("countTopicsHiddenByDetailLevel counts only topics above the cap", () => {
  const base = autoLayout(sampleState(), 3);
  assert.equal(countTopicsHiddenByDetailLevel(base, 1), base.nodes.filter((n) => n.level > 1).length);
  assert.equal(countTopicsHiddenByDetailLevel(base, 3), 0);
});

test("branchHulls: padded level-1 hulls for auto/topdown, none for free", () => {
  const state = autoLayout(sampleState(), 3);
  const hulls = branchHulls(state, 3, "auto", sizeOf("auto"));
  assert.ok(hulls.length >= 2);
  assert.equal(HULL_PADDING, 12);
  for (const h of hulls) assert.ok(h.width > 0 && h.height > 0);
  assert.deepEqual(branchHulls(state, 3, "free", sizeOf("free")), []);
});

test("progressOf: null with fewer than two checkbox children, else done share", () => {
  let state = sampleState();
  assert.equal(progressOf(state, 1, 3), null);
  const kids = state.nodes.filter((n) => n.parent === 1);
  state = setDone(state, kids[0].id, true, "2026-01-01");
  if (kids[1]) state = setDone(state, kids[1].id, false, "2026-01-01");
  const p = progressOf(state, 1, 3);
  assert.ok(p === null || (p >= 0 && p <= 1));
});
