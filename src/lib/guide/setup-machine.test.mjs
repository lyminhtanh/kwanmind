import assert from "node:assert/strict";
import { test } from "node:test";
import {
  INITIAL_SETUP,
  restoreSetup,
  runSetup,
  serializeSetup,
} from "./setup-machine.ts";

function fakeServices(healthResult) {
  const calls = { ensureKey: 0, health: [], saveWorker: [] };
  return {
    calls,
    services: {
      ensureKey: async () => {
        calls.ensureKey++;
      },
      health: async (url) => {
        calls.health.push(url);
        return typeof healthResult === "function" ? healthResult() : healthResult;
      },
      saveWorker: async (url, features) => {
        calls.saveWorker.push([url, features]);
      },
    },
  };
}

const toUrlStep = async (services) => {
  let s = await runSetup(INITIAL_SETUP, { type: "START" }, services);
  for (let i = 0; i < 4; i++) s = await runSetup(s, { type: "NEXT" }, services);
  return s;
};

test("happy path START→key→…→url→SET_URL→done saves the worker", async () => {
  const { services, calls } = fakeServices({ features: ["ai-guide"] });
  let s = await runSetup(INITIAL_SETUP, { type: "START" }, services);
  assert.equal(s.step, "key");
  assert.equal(calls.ensureKey, 1);
  s = await toUrlStep(services);
  assert.equal(s.step, "url");
  s = await runSetup(s, { type: "SET_URL", url: "https://worker.example.dev" }, services);
  assert.equal(s.step, "done");
  assert.deepEqual(calls.saveWorker, [["https://worker.example.dev", ["ai-guide"]]]);
});

test("bad URL stays at url with bad-url error; health problems map to failed codes", async () => {
  const bad = fakeServices({ features: ["ai-guide"] });
  let s = await toUrlStep(bad.services);
  s = await runSetup(s, { type: "SET_URL", url: "không phải url" }, bad.services);
  assert.equal(s.step, "url");
  assert.equal(s.error, "bad-url");
  const key = fakeServices({ features: [], problem: "key" });
  s = await runSetup(await toUrlStep(key.services), { type: "SET_URL", url: "https://w.dev" }, key.services);
  assert.equal(s.step, "failed");
  assert.equal(s.error, "key");
  const noAi = fakeServices({ features: [] });
  s = await runSetup(await toUrlStep(noAi.services), { type: "SET_URL", url: "https://w.dev" }, noAi.services);
  assert.equal(s.error, "no-ai");
  const down = fakeServices(null);
  s = await runSetup(await toUrlStep(down.services), { type: "SET_URL", url: "https://w.dev" }, down.services);
  assert.equal(s.error, "unreachable");
});

test("BACK pops history, CANCEL resets, wrong-step events are no-ops", async () => {
  const { services } = fakeServices({ features: ["ai-guide"] });
  let s = await toUrlStep(services);
  const atUrl = s;
  s = await runSetup(s, { type: "BACK" }, services);
  assert.equal(s.step, "bindings");
  const noop = await runSetup(atUrl, { type: "NEXT" }, services);
  assert.deepEqual(noop, atUrl);
  const cancelled = await runSetup(atUrl, { type: "CANCEL" }, services);
  assert.deepEqual(cancelled, INITIAL_SETUP);
});

test("restore: corrupt/checking resets to idle, valid round-trips", async () => {
  assert.equal(restoreSetup("{bad").reset, true);
  assert.equal(restoreSetup(JSON.stringify({ v: 9, state: INITIAL_SETUP })).reset, true);
  const checking = { ...INITIAL_SETUP, step: "checking", url: "https://w.dev" };
  const r = restoreSetup(serializeSetup(checking));
  assert.equal(r.reset, true);
  assert.equal(r.state.step, "idle");
  const { services } = fakeServices({ features: ["ai-guide"] });
  let s = await runSetup(INITIAL_SETUP, { type: "START" }, services);
  s = await runSetup(s, { type: "NEXT" }, services);
  const ok = restoreSetup(serializeSetup(s));
  assert.equal(ok.reset, false);
  assert.equal(ok.state.step, "cloudflare");
});
