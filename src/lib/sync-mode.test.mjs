import assert from "node:assert/strict";
import { test } from "node:test";
import { detectSyncMode, isIntermediaryHost, isSyncDebounceDue, parseSyncModeOverride, resolveSyncMode, FOLDER_SYNC_DEBOUNCE_MS } from "./sync-mode.ts";

test("intermediary suffixes", () => {
  for (const h of ["kwanmind.pages.dev", "x.pages.dev", "preview-1.vercel.app", "lyminhtanh.github.io"]) assert.equal(isIntermediaryHost(h), true, h);
  for (const h of ["localhost", "127.0.0.1", "kwanmind.example.com", "pages.dev", "notpages.dev"]) assert.equal(isIntermediaryHost(h), false, h);
});
test("folder default on intermediary hosts without OAuth registration", () => {
  assert.equal(detectSyncMode("kwanmind.pages.dev", { driveOriginSupported: false, driveConfigured: true }), "folder");
  assert.equal(detectSyncMode("fork.vercel.app", { driveOriginSupported: false, driveConfigured: true }), "folder");
  assert.equal(detectSyncMode("someone.github.io", { driveOriginSupported: false, driveConfigured: true }), "folder");
});
test("registered OAuth wins overlap and localhost keeps OAuth", () => {
  assert.equal(detectSyncMode("kwanmind.vercel.app"), "oauth");
  assert.equal(detectSyncMode("localhost"), "oauth");
  assert.equal(detectSyncMode("127.0.0.1"), "oauth");
});
test("custom domain: OAuth only when registered + configured, else folder", () => {
  assert.equal(detectSyncMode("maps.example.com", { driveOriginSupported: false, driveConfigured: true, originRegistered: true }), "oauth");
  assert.equal(detectSyncMode("maps.example.com", { driveOriginSupported: false, driveConfigured: true }), "folder");
  assert.equal(detectSyncMode("maps.example.com", { driveOriginSupported: false, driveConfigured: false, originRegistered: true }), "folder");
  // Registered origins keep OAuth even without a client ID in this build.
  assert.equal(detectSyncMode("kwanmind.vercel.app", { driveConfigured: false }), "oauth");
  assert.equal(detectSyncMode("localhost", { driveConfigured: false }), "oauth");
});
test("manual override wins and parses strictly", () => {
  assert.equal(resolveSyncMode("folder", "oauth"), "oauth");
  assert.equal(resolveSyncMode("oauth", "folder"), "folder");
  assert.equal(resolveSyncMode("folder", null), "folder");
  assert.equal(parseSyncModeOverride("folder"), "folder");
  assert.equal(parseSyncModeOverride("bogus"), null);
  assert.equal(parseSyncModeOverride(null), null);
});
test("debounce due after 2s", () => {
  assert.equal(FOLDER_SYNC_DEBOUNCE_MS, 2000);
  assert.equal(isSyncDebounceDue(1000, 2999), false);
  assert.equal(isSyncDebounceDue(1000, 3000), true);
});
