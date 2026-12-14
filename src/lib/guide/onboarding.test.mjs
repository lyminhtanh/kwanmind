import assert from "node:assert/strict";
import { test } from "node:test";
import {
  INITIAL_ONBOARDING,
  ONBOARDING_KEY,
  initialOnboarding,
  restoreOnboarding,
  serializeOnboarding,
} from "./onboarding.ts";
import { runOnboarding } from "./onboarding-machine.ts";

function fakeServices(behavior = {}) {
  const calls = [];
  let failuresLeft = behavior.failTimes ?? 0;
  return {
    calls,
    services: {
      applyTheme: async (choice) => {
        calls.push({ kind: "theme", choice });
        if (failuresLeft > 0) { failuresLeft--; throw new Error("boom"); }
      },
      applyStylesheet: async (id) => { calls.push({ kind: "stylesheet", id }); },
      openSample: async () => { calls.push({ kind: "openSample" }); },
      startFirstMap: async () => { calls.push({ kind: "startFirstMap" }); },
    },
  };
}

test("restore: empty -> INITIAL reset:false; corrupt/unknown v/unknown step -> INITIAL reset:true", () => {
  assert.deepEqual(restoreOnboarding(null), { state: INITIAL_ONBOARDING, reset: false });
  assert.equal(restoreOnboarding("{not json").reset, true);
  assert.equal(restoreOnboarding(JSON.stringify({ v: 99, state: {} })).reset, true);
  const bad = restoreOnboarding(JSON.stringify({ v: 1, state: { step: "bogus" } }));
  assert.equal(bad.reset, true);
  assert.equal(bad.state.step, "idle");
});

test("restore: firstMap mid-apply falls back to sample, never resumes", () => {
  const s = { ...initialOnboarding("en"), step: "firstMap", themeChoice: "light" };
  const r = restoreOnboarding(serializeOnboarding(s));
  assert.equal(r.reset, false);
  assert.equal(r.state.step, "sample");
  assert.equal(r.state.themeChoice, "light");
  assert.equal(r.state.lang, "en");
});

test("happy path theme->stylesheet->sample->firstMap->done applies choices", async () => {
  const { services, calls } = fakeServices();
  let s = await runOnboarding(INITIAL_ONBOARDING, { type: "START" }, services);
  assert.equal(s.step, "theme");
  s = await runOnboarding(s, { type: "PICK_THEME", choice: "light" }, services);
  assert.equal(s.step, "stylesheet");
  assert.equal(s.themeChoice, "light");
  s = await runOnboarding(s, { type: "PICK_STYLESHEET", id: "night" }, services);
  assert.equal(s.step, "stylesheet"); // live preview only, no auto-advance
  assert.equal(s.stylesheetChoice, "night");
  s = await runOnboarding(s, { type: "NEXT" }, services);
  assert.equal(s.step, "sample");
  s = await runOnboarding(s, { type: "OPEN_SAMPLE" }, services);
  assert.equal(s.step, "firstMap");
  assert.equal(s.sampleViewed, true);
  s = await runOnboarding(s, { type: "START_FIRST_MAP" }, services);
  assert.equal(s.step, "done");
  assert.equal(s.firstMapStarted, true);
  assert.deepEqual(calls.map((c) => c.kind), ["theme", "stylesheet", "openSample", "startFirstMap"]);
  assert.equal(ONBOARDING_KEY, "kwanmind.onboarding.v1");
});

test("collapsed flag round-trips through serialize/restore; absent defaults false", () => {
  const s = { ...initialOnboarding("vi"), step: "stylesheet", collapsed: true };
  assert.equal(restoreOnboarding(serializeOnboarding(s)).state.collapsed, true);
  const legacy = { ...initialOnboarding("vi"), step: "theme" };
  delete legacy.collapsed;
  assert.equal(restoreOnboarding(JSON.stringify({ v: 1, state: legacy })).state.collapsed, false);
});

test("system theme, skip clears choice, cancel marks remaining skipped without undoing choices", async () => {
  const { services } = fakeServices();
  let s = await runOnboarding(INITIAL_ONBOARDING, { type: "START" }, services);
  s = await runOnboarding(s, { type: "PICK_THEME", choice: "system" }, services);
  assert.equal(s.themeChoice, "system");
  s = await runOnboarding(s, { type: "SKIP" }, services);
  assert.equal(s.step, "sample");
  assert.deepEqual(s.skipped, ["stylesheet"]);
  assert.equal(s.stylesheetChoice, null);
  s = await runOnboarding(s, { type: "CANCEL" }, services);
  assert.equal(s.step, "done");
  assert.equal(s.themeChoice, "system");
  assert.ok(s.skipped.includes("sample") && s.skipped.includes("firstMap"));
});

test("BACK from stylesheet keeps themeChoice; BACK at theme is no-op; wrong-step events no-op", async () => {
  const { services } = fakeServices();
  let s = await runOnboarding(INITIAL_ONBOARDING, { type: "START" }, services);
  const atTheme = s;
  s = await runOnboarding(s, { type: "BACK" }, services);
  assert.deepEqual(s, atTheme);
  s = await runOnboarding(s, { type: "PICK_THEME", choice: "dark" }, services);
  s = await runOnboarding(s, { type: "BACK" }, services);
  assert.equal(s.step, "theme");
  assert.equal(s.themeChoice, "dark");
  const noop = await runOnboarding(s, { type: "PICK_STYLESHEET", id: "night" }, services);
  assert.equal(noop.step, "theme");
});

test("service failure -> failed, RETRY returns to failing step", async () => {
  const { services } = fakeServices({ failTimes: 1 });
  let s = await runOnboarding(INITIAL_ONBOARDING, { type: "START" }, services);
  s = await runOnboarding(s, { type: "PICK_THEME", choice: "light" }, services);
  assert.equal(s.step, "failed");
  assert.equal(s.error, "apply");
  s = await runOnboarding(s, { type: "RETRY" }, services);
  assert.equal(s.step, "theme");
  assert.equal(s.error, null);
});

test("unknown preset id is a no-op guard", async () => {
  const { services } = fakeServices();
  let s = await runOnboarding(INITIAL_ONBOARDING, { type: "START" }, services);
  s = await runOnboarding(s, { type: "SKIP" }, services);
  const before = s;
  s = await runOnboarding(s, { type: "PICK_STYLESHEET", id: "nope" }, services);
  assert.deepEqual(s, before);
});
