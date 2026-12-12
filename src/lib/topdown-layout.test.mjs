import assert from "node:assert/strict";
import { test } from "node:test";
import { topDownLayoutOne } from "./topdown-layout.ts";
import {getTopic} from "./tree.ts";
import {parseMindmap, topDownLayout} from "./mindmap.ts";

test("topDownLayoutOne: root on top, parent centred, matches topDownLayout", () => {
  const state = parseMindmap({
    langs: ["en"],
    root: {
      t: { en: "Root" },
      d: { en: "r" },
      l: 1,
      c: [
        { t: { en: "A" }, d: { en: "a" }, l: 1, c: [{ t: { en: "A1" }, d: { en: "a1" }, l: 2 }] },
        { t: { en: "B" }, d: { en: "b" }, l: 1 },
      ],
    },
  });
  const laid = topDownLayoutOne(state, 3);
  assert.equal(getTopic(laid, 1).y, 24);
  assert.deepEqual(laid.nodes.map((n) => [n.x, n.y]), topDownLayout(state, 3).nodes.map((n) => [n.x, n.y]));
  assert.equal(topDownLayoutOne(state, 3, {}, 999), state);
});
