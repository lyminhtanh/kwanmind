import assert from "node:assert/strict";
import { test } from "node:test";
// ADR 0097 slice 2: due/recurrence pure helpers moved verbatim to ./due.ts;
// ./mindmap.ts imports + re-exports them. This pins the direct import path.
import { sanitizeDueDate, sanitizeRecurrence, dueStatus, nextDueDate } from "./due.ts";
import { sanitizeDueDate as viaBarrelDate, sanitizeRecurrence as viaBarrelRpt, dueStatus as viaBarrelStatus } from "./mindmap.ts";

test("due.ts: direct and barrel imports are the same function", () => {
  assert.equal(sanitizeDueDate, viaBarrelDate);
  assert.equal(sanitizeRecurrence, viaBarrelRpt);
  assert.equal(dueStatus, viaBarrelStatus);
});

test("due.ts: direct helpers behave as before", () => {
  assert.equal(sanitizeDueDate("2026-02-29"), null);
  assert.equal(sanitizeRecurrence("weekly"), "weekly");
  assert.equal(dueStatus({ done: false, due: "2026-12-08" }, "2026-12-09"), "overdue");
  assert.equal(nextDueDate("2026-01-31", "monthly", "2026-01-01"), "2026-02-28");
});
