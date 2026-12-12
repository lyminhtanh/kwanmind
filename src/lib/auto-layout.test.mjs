import assert from "node:assert/strict";
import { test } from "node:test";
import { autoLayoutOne } from "./auto-layout.ts";
import {autoLayout} from "./mindmap.ts";
import {parseMindmap} from "./parse.ts";

const state = () =>
  parseMindmap({
    langs: ["en"],
    root: {
      t: { en: "Root" },
      d: { en: "r" },
      l: 1,
      c: [
        { t: { en: "A" }, d: { en: "a" }, l: 1 },
        { t: { en: "Bee" }, d: { en: "b" }, l: 1, c: [{ t: { en: "B1" }, d: { en: "b1" }, l: 2 }] },
      ],
    },
  });

test("autoLayoutOne: direct import matches single-root autoLayout", () => {
  const s = state();
  assert.deepEqual(autoLayoutOne(s, 2), autoLayout(s, 2));
  const laid = autoLayoutOne(s, 2);
  assert.equal(laid.nodes.find((n) => n.id === 1).x, 24);
});

test("autoLayoutOne: missing root returns state untouched", () => {
  const s = state();
  assert.equal(autoLayoutOne(s, 2, {}, 9999), s);
});

test("autoLayout: direct import matches barrel re-export and stackRootLayouts wrapper", async () => {
  const engine = await import("./auto-layout.ts");
  const { stackRootLayouts } = await import("./stack-layout.ts");
  const barrel = await import("./mindmap.ts");
  assert.equal(engine.autoLayout, barrel.autoLayout);
  const s = (await import("./parse.ts")).parseMindmap({
    langs: ["en"],
    root: { t: { en: "Root" }, d: { en: "r" }, l: 1, c: [{ t: { en: "A" }, d: { en: "a" }, l: 1 }] },
  });
  assert.deepEqual(engine.autoLayout(s, 2), stackRootLayouts(s, 2, {}, "auto", (s2, m, o, id) => engine.autoLayoutOne(s2, m, o, id)));
});
