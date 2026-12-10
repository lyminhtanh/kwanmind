import assert from "node:assert/strict";
import { test } from "node:test";
import { autoLayoutOne } from "./auto-layout.ts";
import { autoLayoutOne as viaBarrelAutoLayoutOne, autoLayout, parseMindmap } from "./mindmap.ts";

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

test("autoLayoutOne: direct import matches barrel re-export and single-root autoLayout", () => {
  const s = state();
  assert.equal(autoLayoutOne, viaBarrelAutoLayoutOne);
  assert.deepEqual(autoLayoutOne(s, 2), autoLayout(s, 2));
  const laid = autoLayoutOne(s, 2);
  assert.equal(laid.nodes.find((n) => n.id === 1).x, 24);
});

test("autoLayoutOne: missing root returns state untouched", () => {
  const s = state();
  assert.equal(autoLayoutOne(s, 2, {}, 9999), s);
});
