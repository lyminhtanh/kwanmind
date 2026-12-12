import assert from "node:assert/strict";
import { test } from "node:test";
import { stackRootLayouts } from "./stack-layout.ts";
import { stackRootLayouts as viaBarrel } from "./mindmap.ts";
import {blankState} from "./sample.ts";
import {getTopic} from "./tree.ts";
import {autoLayout} from "./mindmap.ts";
import { autoLayoutOne } from "./auto-layout.ts";

function forest() {
  const s = blankState();
  const mk = (id, parent, level, en) => ({ id, parent, level, text: { en }, def: {}, done: null, icon: null, image: null, x: 0, y: 0, collapsed: false });
  s.nodes = [mk(1,0,1,"Root One"), mk(2,1,1,"Branch A"), mk(3,2,2,"Leaf"), mk(10,0,1,"Root Two"), mk(11,10,1,"Branch B")];
  s.nextId = 12; return s;
}
test("stack-layout: direct export equals barrel re-export and autoLayout", () => {
  assert.equal(stackRootLayouts, viaBarrel);
  const s = forest();
  const direct = stackRootLayouts(s, 2, {}, "auto", autoLayoutOne);
  assert.deepEqual(direct, autoLayout(s, 2, {}));
  // second root stacked below first (vertical, no overlap in y for auto)
  const r2 = getTopic(direct, 10); const r1 = getTopic(direct, 1);
  assert.ok(r2.y > r1.y);
});
test("stack-layout: single root passes through untouched to engine", () => {
  const s = blankState();
  assert.deepEqual(stackRootLayouts(s, 2, {}, "auto", autoLayoutOne), autoLayoutOne(s, 2, {}, s.nodes[0].id));
});
