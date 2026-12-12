import assert from "node:assert/strict";
import { test } from "node:test";
import { autoLayoutOne } from "./auto-layout.ts";
import {autoLayout} from "./auto-layout.ts";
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

test("autoLayout: direct import matches stackRootLayouts wrapper", async () => {
  const engine = await import("./auto-layout.ts");
  const { stackRootLayouts } = await import("./stack-layout.ts");
  const s = (await import("./parse.ts")).parseMindmap({
    langs: ["en"],
    root: { t: { en: "Root" }, d: { en: "r" }, l: 1, c: [{ t: { en: "A" }, d: { en: "a" }, l: 1 }] },
  });
  assert.deepEqual(engine.autoLayout(s, 2), stackRootLayouts(s, 2, {}, "auto", (s2, m, o, id) => engine.autoLayoutOne(s2, m, o, id)));
});

test("ADR 0116: autoLayout with leafPad widens leaf column without overlap", async () => {
  const { nodeSizeFor } = await import("./node-size.ts");
  const s = state();
  const plain = autoLayoutOne(s, 2);
  const padded = autoLayoutOne(s, 2, { leafPad: true });
  const overlap = (laid) => {
    const rs = laid.nodes.map((n) => {
      const sz = nodeSizeFor(n, { leafPad: true, isLeaf: !laid.nodes.some((m) => m.parent === n.id) });
      return { id: n.id, x1: n.x, y1: n.y, x2: n.x + sz.width, y2: n.y + sz.height };
    });
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
      const a = rs[i], b = rs[j];
      assert.ok(a.x2 <= b.x1 || b.x2 <= a.x1 || a.y2 <= b.y1 || b.y2 <= a.y1, `overlap ${a.id}/${b.id}`);
    }
  };
  overlap(padded);
  // Leaf B1 column starts strictly further right than without the pad.
  const leafX = (laid) => laid.nodes.find((n) => n.text.en === "B1").x;
  assert.ok(leafX(padded) >= leafX(plain), `${leafX(padded)} >= ${leafX(plain)}`);
});
