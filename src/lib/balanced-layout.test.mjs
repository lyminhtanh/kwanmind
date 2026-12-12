import assert from "node:assert/strict";
import { test } from "node:test";
import { balancedLayoutOne } from "./balanced-layout.ts";
import { balancedLayoutOne as viaBarrelBalancedLayoutOne, balancedLayout, parseMindmap } from "./mindmap.ts";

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
        { t: { en: "C" }, d: { en: "c" }, l: 1 },
      ],
    },
  });

test("balancedLayoutOne: direct import matches barrel re-export and single-root balancedLayout", () => {
  const s = state();
  assert.equal(balancedLayoutOne, viaBarrelBalancedLayoutOne);
  assert.deepEqual(balancedLayoutOne(s, 2), balancedLayout(s, 2));
  const laid = balancedLayoutOne(s, 2);
  const minX = Math.min(...laid.nodes.map((n) => n.x));
  const minY = Math.min(...laid.nodes.map((n) => n.y));
  assert.equal(minX, 24);
  assert.equal(minY, 24);
});

test("balancedLayoutOne: missing root returns state untouched", () => {
  const s = state();
  assert.equal(balancedLayoutOne(s, 2, {}, 9999), s);
});

test("balancedLayout: direct import matches barrel re-export and stackRootLayouts wrapper", async () => {
  const engine = await import("./balanced-layout.ts");
  const { stackRootLayouts } = await import("./stack-layout.ts");
  const barrel = await import("./mindmap.ts");
  assert.equal(engine.balancedLayout, barrel.balancedLayout);
  const s = (await import("./mindmap.ts")).parseMindmap({
    langs: ["en"],
    root: { t: { en: "Root" }, d: { en: "r" }, l: 1, c: [{ t: { en: "A" }, d: { en: "a" }, l: 1 }] },
  });
  assert.deepEqual(engine.balancedLayout(s, 2), stackRootLayouts(s, 2, {}, "balanced", (s2, m, o, id) => engine.balancedLayoutOne(s2, m, o, id)));
});
