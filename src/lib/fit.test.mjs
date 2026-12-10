import assert from "node:assert/strict";
import { test } from "node:test";
// ADR 0097 slice 6: fit/zoom + outline-first helpers moved verbatim to
// ./fit.ts; ./mindmap.ts re-exports them. This pins the direct path.
import {
  FIT_INSETS,
  boundsOfSized,
  clampManualZoom,
  fitView,
  isOverviewZoom,
  shouldOpenOutlineFirst,
  stepManualZoom,
} from "./fit.ts";
import {
  FIT_INSETS as barrelInsets,
  boundsOfSized as viaBarrelBounds,
  fitView as viaBarrelFit,
} from "./mindmap.ts";

test("fit.ts: direct and barrel imports are identical", () => {
  assert.equal(fitView, viaBarrelFit);
  assert.equal(boundsOfSized, viaBarrelBounds);
  assert.equal(FIT_INSETS, barrelInsets);
});

test("fit.ts: clampManualZoom clamps to [0.3, 2]", () => {
  assert.equal(clampManualZoom(0.1), 0.3);
  assert.equal(clampManualZoom(1), 1);
  assert.equal(clampManualZoom(5), 2);
});

test("fit.ts: stepManualZoom from overview shrinks proportionally", () => {
  assert.ok(Math.abs(stepManualZoom(0.05, 1) - 0.08) < 1e-9);
  assert.ok(Math.abs(stepManualZoom(1, 1) - 1.15) < 1e-9);
  assert.equal(stepManualZoom(0.35, -1), 0.3);
  assert.equal(isOverviewZoom(0.1), true);
  assert.equal(isOverviewZoom(0.3), false);
});

test("fit.ts: fitView frames bounds inside insets", () => {
  const v = fitView({ x: 0, y: 0, width: 1000, height: 500 }, { width: 1048, height: 572 });
  assert.ok(v.zoom > 0 && v.zoom <= 1.5);
  assert.equal(FIT_INSETS.bottom, 72);
});

test("fit.ts: shouldOpenOutlineFirst thresholds and empty cases", () => {
  const stage = { width: 100, height: 100 };
  assert.equal(shouldOpenOutlineFirst(null, stage), false);
  assert.equal(shouldOpenOutlineFirst({ x: 0, y: 0, width: 10, height: 10 }, stage), false);
  assert.equal(shouldOpenOutlineFirst({ x: 0, y: 0, width: 10, height: 221 }, stage), true);
  assert.equal(shouldOpenOutlineFirst({ x: 0, y: 0, width: 301, height: 10 }, stage), true);
  assert.equal(shouldOpenOutlineFirst({ x: 0, y: 0, width: 10, height: 220 }, stage), false);
});

test("fit.ts: boundsOfSized", () => {
  assert.equal(boundsOfSized([]), null);
  assert.deepEqual(boundsOfSized([{ x: 1, y: 2, width: 3, height: 4 }]), { x: 1, y: 2, width: 3, height: 4 });
});
