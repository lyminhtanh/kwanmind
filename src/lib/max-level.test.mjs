import assert from "node:assert/strict";
import test from "node:test";
import { FULL_MAX_LEVEL, effectiveMaxLevel, initialMaxLevel, isCleanMode, parseStoredMaxLevel } from "./max-level.ts";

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

test("clean mode pins the cap to Full and keeps the stored choice for Easy Read", () => {
  assert.equal(isCleanMode(false), true);
  assert.equal(isCleanMode(true), false);
  for (const stored of [1, 2, 3]) assert.equal(effectiveMaxLevel(stored, { clean: true }), FULL_MAX_LEVEL);
  assert.equal(effectiveMaxLevel(1, { clean: false }), 1);
});
