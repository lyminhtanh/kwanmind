import assert from "node:assert/strict";
import test from "node:test";
import { FULL_MAX_LEVEL, initialMaxLevel, parseStoredMaxLevel } from "./max-level.ts";

test("fresh user (nothing stored) defaults to Full — every level shown", () => {
  assert.equal(initialMaxLevel(null), FULL_MAX_LEVEL);
  assert.equal(FULL_MAX_LEVEL, 3);
});

test("a stored shown-depth choice is kept, not overwritten by the default", () => {
  assert.equal(initialMaxLevel("1"), 1);
  assert.equal(initialMaxLevel("2"), 2);
  assert.equal(initialMaxLevel("3"), 3);
});

test("corrupt stored values fall back to Full", () => {
  for (const raw of ["", "0", "4", "x", "2.5", "  "]) {
    assert.equal(parseStoredMaxLevel(raw), null, raw);
    assert.equal(initialMaxLevel(raw), FULL_MAX_LEVEL, raw);
  }
});
