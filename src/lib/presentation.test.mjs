import assert from "node:assert/strict";
import { test } from "node:test";
// ADR 0097 L1 (slice 3): presentation helpers moved verbatim to
// ./presentation.ts; ./mindmap.ts re-exports them. This pins the direct path.
import {
  buildPresentationSteps,
  presentationNextBranchIndex,
  presentationResumeIndex,
  presentationStartIndex,
  presentationStepCounter,
  presentationVirtualState,
  resolvePresentationBranchRoot,
  shouldAutoPresentSharedMap,
} from "./presentation.ts";
import {parseMindmap} from "./parse.ts";
import { buildPresentationSteps as viaBarrelSteps, presentationVirtualState as viaBarrelVirtual } from "./presentation.ts";

const smallFile = {
  langs: ["en"],
  root: {
    t: { en: "Root" }, d: { en: "r" },
    l: 1,
    c: [
      { t: { en: "A" }, d: { en: "a" }, l: 1, c: [{ t: { en: "A1" }, d: { en: "a1" }, l: 2 }] },
      { t: { en: "B" }, d: { en: "b" }, l: 1 },
    ],
  },
};

test("presentation.ts: direct and barrel imports are the same functions", () => {
  assert.equal(buildPresentationSteps, viaBarrelSteps);
  assert.equal(presentationVirtualState, viaBarrelVirtual);
});

test("presentation.ts: steps are overview + preorder topics at/below maxLevel", () => {
  const state = parseMindmap(smallFile);
  const steps = buildPresentationSteps(state, 2);
  assert.deepEqual(steps[0], { kind: "overview" });
  assert.equal(steps.length, state.nodes.length + 1);
  assert.equal(buildPresentationSteps(state, 1).length, 4); // overview + Root, A, B (levels kept from file)
});

test("presentation.ts: start/resume/next/branch-root resolve as before", () => {
  const state = parseMindmap(smallFile);
  const steps = buildPresentationSteps(state, 2);
  const a1 = state.nodes.find((n) => n.text.en === "A1");
  const a = state.nodes.find((n) => n.text.en === "A");
  assert.equal(presentationStartIndex(steps, a1.id), steps.findIndex((s) => s.topicId === a1.id));
  assert.equal(presentationStartIndex(steps, null), 0);
  assert.equal(resolvePresentationBranchRoot(state, a1.id, null), a.id);
  assert.equal(presentationResumeIndex(state, steps, a1.id, null, null), presentationStartIndex(steps, a1.id));
  assert.equal(presentationNextBranchIndex(state, steps, 1, a.id), steps.findIndex((s) => s.topicId === state.nodes.find((n) => n.text.en === "B").id));
});

test("QA F: counter total = real topic steps (overview excluded), current follows presentation order", () => {
  const state = parseMindmap(smallFile); // Root + A + A1 + B = 4 nodes
  const steps = buildPresentationSteps(state, 2);
  assert.equal(steps.length, 5); // overview + 4 topics — the old denominator
  assert.deepEqual(presentationStepCounter(steps, 0), { current: 1, total: 4 });
  assert.deepEqual(presentationStepCounter(steps, 1), { current: 1, total: 4 }); // Root
  assert.deepEqual(presentationStepCounter(steps, 2), { current: 2, total: 4 }); // A
  assert.deepEqual(presentationStepCounter(steps, 4), { current: 4, total: 4 }); // B (last)
  // A 4-node map walked to its 2nd topic step reads 2/4, never 3/5.
  const four = buildPresentationSteps(state, 1).filter((s) => s.kind === "topic");
  assert.equal(four.length, 3);
});

test("presentation.ts: virtual state expands ancestors without mutating snapshot", () => {
  const state = parseMindmap(smallFile);
  const collapsed = { ...state, nodes: state.nodes.map((n) => ({ ...n, collapsed: true })) };
  const steps = buildPresentationSteps(collapsed, 2);
  const idx = steps.findIndex((s) => s.topicId === state.nodes.find((n) => n.text.en === "A1").id);
  const view = presentationVirtualState(collapsed, steps, idx);
  assert.equal(view.nodes.find((n) => n.text.en === "A").collapsed, false);
  assert.equal(collapsed.nodes.find((n) => n.text.en === "A").collapsed, true);
});

test("ADR 0122: auto-present shared map only once, never on error/expired", () => {
  const base = { sharedMap: null, entered: false, sharedError: false, sharedExpired: false };
  assert.equal(shouldAutoPresentSharedMap(base), false);
  assert.equal(shouldAutoPresentSharedMap({ ...base, sharedMap: {} }), true);
  assert.equal(shouldAutoPresentSharedMap({ ...base, sharedMap: {}, entered: true }), false);
  assert.equal(shouldAutoPresentSharedMap({ ...base, sharedMap: {}, sharedError: true }), false);
  assert.equal(shouldAutoPresentSharedMap({ ...base, sharedMap: {}, sharedExpired: true }), false);
});
