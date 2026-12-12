import assert from "node:assert/strict";
import test from "node:test";
import { shouldCheckForUpdate, shouldReloadOnUpdate, shouldSendRefresh } from "./pwa-update.ts";

const safe = { editing: false, saveState: "saved", alreadyReloaded: false, alreadyHandled: false };

test("reloads when idle, saved, and not yet reloaded/handled", () => {
  assert.equal(shouldReloadOnUpdate(safe), true);
});

test("defers while editing a node", () => {
  assert.equal(shouldReloadOnUpdate({ ...safe, editing: true }), false);
});

test("defers while save is in flight or failed", () => {
  assert.equal(shouldReloadOnUpdate({ ...safe, saveState: "saving" }), false);
  assert.equal(shouldReloadOnUpdate({ ...safe, saveState: "unsaved" }), false);
});

test("loop guards: never reloads twice for one update", () => {
  assert.equal(shouldReloadOnUpdate({ ...safe, alreadyReloaded: true }), false);
  assert.equal(shouldReloadOnUpdate({ ...safe, alreadyHandled: true }), false);
});

test("update checks are throttled to one per minute", () => {
  assert.equal(shouldCheckForUpdate(0, 0), false); // lastCheck defaults to "just checked"
  assert.equal(shouldCheckForUpdate(60_000, 0), true);
  assert.equal(shouldCheckForUpdate(59_999, 0), false);
  assert.equal(shouldCheckForUpdate(60_000, 0), true);
  assert.equal(shouldCheckForUpdate(120_000, 60_000), true);
});

test("shell refresh is only sent while online", () => {
  assert.equal(shouldSendRefresh(true), true);
  assert.equal(shouldSendRefresh(false), false);
});
