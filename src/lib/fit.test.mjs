import assert from "node:assert/strict";
import { test } from "node:test";
// ADR 0097 slice 6: fit/zoom + outline-first helpers moved verbatim to
// ./fit.ts directly (barrel re-export removed in L3 fit slice).
import {
  FIT_INSETS,
  FIT_READABILITY_MIN_ZOOM,
  boundsOfSized,
  clampManualZoom,
  fitView,
  isOverviewZoom,
  stepManualZoom,
} from "./fit.ts";


test("fit.ts: clampManualZoom clamps to [0.3, 2]", () => {
  assert.equal(clampManualZoom(0.1), 0.3);
  assert.equal(clampManualZoom(1), 1);
  assert.equal(clampManualZoom(5), 2);
});

test("fit.ts: stepManualZoom is a fixed x1.2 ratio (QA C-bottombar #3)", () => {
  assert.ok(Math.abs(stepManualZoom(0.05, 1) - 0.06) < 1e-9);
  assert.ok(Math.abs(stepManualZoom(0.23, 1) - 0.276) < 1e-9);
  assert.ok(Math.abs(stepManualZoom(1, 1) - 1.2) < 1e-9);
  assert.equal(stepManualZoom(0.35, -1), 0.3);
  assert.equal(isOverviewZoom(0.1), true);
  assert.equal(isOverviewZoom(0.3), false);
});

test("fit.ts: fitView frames bounds inside insets", () => {
  const v = fitView({ x: 0, y: 0, width: 1000, height: 500 }, { width: 1048, height: 572 });
  assert.ok(v.zoom > 0 && v.zoom <= 1.5);
  assert.equal(FIT_INSETS.bottom, 72);
});
test("fit.ts: desktop readability floor keeps text legible and allows panning", () => {
  const v = fitView({ x: 0, y: 0, width: 2000, height: 1000 }, { width: 1048, height: 572 }, FIT_INSETS, FIT_READABILITY_MIN_ZOOM);
  assert.equal(v.zoom, 0.75);
});


test("fit.ts: boundsOfSized", () => {
  assert.equal(boundsOfSized([]), null);
  assert.deepEqual(boundsOfSized([{ x: 1, y: 2, width: 3, height: 4 }]), { x: 1, y: 2, width: 3, height: 4 });
});
