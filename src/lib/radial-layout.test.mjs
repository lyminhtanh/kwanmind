import assert from "node:assert/strict";
import { test } from "node:test";
import { radialLayoutOne, radialLayout as directRadialLayout, RADIAL_RING_GAP } from "./radial-layout.ts";
import { stackRootLayouts } from "./stack-layout.ts";
import { radialLayoutOne as viaBarrelRadialLayoutOne, RADIAL_RING_GAP as viaBarrelGap, radialLayout, parseMindmap } from "./mindmap.ts";

const state = () =>
  parseMindmap({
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

test("radialLayoutOne: direct import matches barrel re-export and single-root radialLayout", () => {
  const s = state();
  assert.equal(radialLayoutOne, viaBarrelRadialLayoutOne);
  assert.equal(RADIAL_RING_GAP, viaBarrelGap);
  assert.equal(RADIAL_RING_GAP, 18);
  assert.deepEqual(radialLayoutOne(s, 3), radialLayout(s, 3));
  const laid = radialLayoutOne(s, 3);
  const xs = laid.nodes.map((n) => n.x);
  const ys = laid.nodes.map((n) => n.y);
  assert.equal(Math.min(...xs), 24);
  assert.equal(Math.min(...ys), 24);
});

test("radialLayoutOne: missing root returns state untouched", () => {
  const s = state();
  assert.equal(radialLayoutOne(s, 3, {}, 9999), s);
});

test("radialLayout: direct import matches barrel re-export and stackRootLayouts wrapper", () => {
  const s = state();
  assert.equal(directRadialLayout, radialLayout);
  assert.deepEqual(
    directRadialLayout(s, 3),
    stackRootLayouts(s, 3, {}, "radial", (s2, m, o, id) => radialLayoutOne(s2, m, o, id)),
  );
});
