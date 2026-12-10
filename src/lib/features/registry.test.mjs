import assert from "node:assert/strict";
import { test } from "node:test";
import { FEATURES, commandsForEnabledFeatures, featureChunkPattern, getFeatureManifest } from "./registry.ts";

test("pomodoro manifest names its ports, namespace and palette command", () => {
  const manifest = getFeatureManifest("pomodoro");
  assert.ok(manifest);
  assert.equal(manifest.version, "1.0.0");
  assert.equal(manifest.apiVersion, "1");
  assert.equal(manifest.storageNamespace, "kwanmind.pomodoro.v1");
  assert.deepEqual(manifest.paletteCommands, [
    { id: "pomodoro.open", label: { vi: "Bắt đầu phiên Hẹn giờ tập trung", en: "Start a focus-timer session" } },
  ]);
  for (const port of ["map.selection", "map.writeDone", "clock", "storage", "notify", "ui.palette", "ui.chip"]) {
    assert.ok(manifest.ports.includes(port), port);
  }
  assert.equal(getFeatureManifest("missing"), null);
});

test("a disabled or unloaded feature contributes no palette commands", () => {
  assert.deepEqual(commandsForEnabledFeatures(new Set(), new Set()), []);
  assert.deepEqual(commandsForEnabledFeatures(new Set(["pomodoro"]), new Set()), []);
  assert.deepEqual(commandsForEnabledFeatures(new Set(), new Set(["pomodoro"])), []);
  const visible = commandsForEnabledFeatures(new Set(["pomodoro"]), new Set(["pomodoro"]));
  assert.equal(visible.length, 1);
  assert.equal(visible[0].featureId, "pomodoro");
  assert.equal(visible[0].id, "pomodoro.open");
});

test("the service-worker exemption pattern matches only this feature's chunks", () => {
  const pattern = featureChunkPattern("pomodoro");
  assert.equal(pattern.test("/kwanmind/_next/static/chunks/feature-pomodoro-abc123.js"), true);
  assert.equal(pattern.test("/_next/static/chunks/123-feature-pomodoro_abc.js"), false);
  assert.equal(pattern.test("/_next/static/chunks/other-abc.js"), false);
});

test("every manifest carries the fields the host needs", () => {
  for (const manifest of FEATURES) {
    assert.ok(manifest.id && manifest.version && manifest.apiVersion && manifest.storageNamespace);
    assert.equal(typeof manifest.loader, "function");
    assert.ok(manifest.name.vi && manifest.name.en);
  }
});
