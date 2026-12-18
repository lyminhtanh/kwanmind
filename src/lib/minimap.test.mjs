import assert from "node:assert/strict";
import { test } from "node:test";
import { minimapMaxForViewport, minimapModel, minimapPointToMap, shouldShowMinimap } from "./minimap.ts";

const bounds = { x: 100, y: 50, width: 1000, height: 500 };
const rects = [
  { id: 1, x: 100, y: 50, width: 100, height: 40, color: "mint" },
  { id: 2, x: 1000, y: 510, width: 100, height: 40 },
];

test("minimapModel scales rects+viewport into fitted box, min sizes", () => {
  const m = minimapModel(rects, bounds, { x: 100, y: 50, width: 500, height: 250 }, 180, 120);
  assert.equal(m.scale, 0.18);
  assert.equal(Math.round(m.width), 180);
  assert.equal(Math.round(m.height), 90);
  assert.equal(m.rects[0].x, 0);
  assert.equal(m.rects[1].x, 162);
  assert.equal(m.rects[1].y, 82.8);
  assert.equal(m.viewport.width, 90);
  assert.equal(m.rects[1].color, "neutral");
});

test("minimapPointToMap inverts scaling", () => {
  const m = minimapModel(rects, bounds, { x: 0, y: 0, width: 10, height: 10 });
  const p = minimapPointToMap(90, 45, bounds, m);
  assert.equal(p.x, 600);
  assert.equal(p.y, 300);
});

test("ADR 0104 slice 5: mobile minimap box shrinks <=560px, desktop unchanged", () => {
  assert.deepEqual(minimapMaxForViewport(360), { maxW: 96, maxH: 64 });
  assert.deepEqual(minimapMaxForViewport(560), { maxW: 96, maxH: 64 });
  assert.deepEqual(minimapMaxForViewport(561), { maxW: 180, maxH: 120 });
  const { maxW, maxH } = minimapMaxForViewport(360);
  const m = minimapModel(rects, bounds, { x: 100, y: 50, width: 500, height: 250 }, maxW, maxH);
  assert.ok(m.width <= 96 && m.height <= 64);
});

test("gate: hidden at fit/presentation/editing/overview; ADR 0104 slice 5 shows shrunk on mobile", () => {
  const base = { treeBounds: bounds, stageW: 800, stageH: 600, viewportWidth: 1024, zoom: 1, presenting: false, editing: false, topicCount: 2 };
  assert.equal(shouldShowMinimap(base), true);
  assert.equal(shouldShowMinimap({ ...base, treeBounds: { x: 0, y: 0, width: 100, height: 100 } }), false);
  assert.equal(shouldShowMinimap({ ...base, presenting: true }), false);
  assert.equal(shouldShowMinimap({ ...base, editing: true }), false);
  assert.equal(shouldShowMinimap({ ...base, viewportWidth: 360 }), true); // ADR 0104 slice 5: always-on shrunk minimap on mobile
  assert.equal(shouldShowMinimap({ ...base, zoom: 0.2 }), false);
  assert.equal(shouldShowMinimap({ ...base, treeBounds: null }), false);
  assert.equal(shouldShowMinimap({ ...base, zoom: 0.5 }), false); // fits stage at this zoom
  assert.equal(shouldShowMinimap({ ...base, zoom: 0.5, forceVisible: true }), true); // ADR 0147 clean desktop: pinned even when tree fits
  assert.equal(shouldShowMinimap({ ...base, zoom: 0.2, forceVisible: true }), true);
  assert.equal(shouldShowMinimap({ ...base, presenting: true, forceVisible: true }), false);
  assert.equal(shouldShowMinimap({ ...base, treeBounds: null, forceVisible: true }), false);
  assert.equal(shouldShowMinimap({ ...base, topicCount: 1, forceVisible: true }), false);
});
