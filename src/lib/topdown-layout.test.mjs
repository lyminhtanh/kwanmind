import assert from "node:assert/strict";
import { test } from "node:test";
import { topDownLayoutOne } from "./topdown-layout.ts";
import {getTopic} from "./tree.ts";
import {topDownLayout} from "./mindmap.ts";
import {parseMindmap} from "./parse.ts";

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

test("topDownLayout: direct import matches barrel re-export and stackRootLayouts wrapper", async () => {
  const engine = await import("./topdown-layout.ts");
  const { stackRootLayouts } = await import("./stack-layout.ts");
  const barrel = await import("./mindmap.ts");
  assert.equal(engine.topDownLayout, barrel.topDownLayout);
  const s = (await import("./parse.ts")).parseMindmap({
    langs: ["en"],
    root: { t: { en: "Root" }, d: { en: "r" }, l: 1, c: [{ t: { en: "A" }, d: { en: "a" }, l: 1 }] },
  });
  assert.deepEqual(engine.topDownLayout(s, 2), stackRootLayouts(s, 2, {}, "topdown", (s2, m, o, id) => engine.topDownLayoutOne(s2, m, o, id)));
});
