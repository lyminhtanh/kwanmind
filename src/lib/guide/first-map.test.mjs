import assert from "node:assert/strict";
import { test } from "node:test";
import {
  INITIAL_FIRST_MAP,
  parseCommand,
  restoreFirstMap,
  serializeFirstMap,
} from "./first-map.ts";
import { runFirstMap } from "./first-map-machine.ts";

function fakeServices(behavior = {}) {
  const calls = [];
  let failuresLeft = behavior.failTimes ?? 0;
  const services = {
    makeApplyId: () => "apply-test-1",
    apply: async (payload) => {
      calls.push({ ...payload });
      if (behavior.delayMs) await new Promise((r) => setTimeout(r, behavior.delayMs));
      if (failuresLeft > 0) {
        failuresLeft--;
        throw new Error("boom");
      }
    },
  };
  return { services, calls };
}

const toReview = async (services) => {
  let s = await runFirstMap(INITIAL_FIRST_MAP, { type: "START" }, services);
  s = await runFirstMap(s, { type: "PICK_GOAL", goal: "learn" }, services);
  s = await runFirstMap(s, { type: "NEXT", name: "Bản đồ học" }, services);
  return runFirstMap(s, { type: "NEXT", branches: ["Khái niệm A", "Ví dụ B"] }, services);
};

test("happy path START→goal→center→branches→review→CONFIRM applies exactly once at CONFIRM", async () => {
  const { services, calls } = fakeServices();
  let s = await runFirstMap(INITIAL_FIRST_MAP, { type: "START" }, services);
  assert.equal(s.step, "goal");
  s = await runFirstMap(s, { type: "PICK_GOAL", goal: "plan" }, services);
  assert.equal(s.step, "center");
  assert.equal(s.goal, "plan");
  s = await runFirstMap(s, { type: "NEXT", name: "Kế hoạch tuần" }, services);
  assert.equal(s.step, "branches");
  s = await runFirstMap(s, { type: "NEXT", branches: ["Việc 1", "Việc 2", "Việc 3", "Việc 4"] }, services);
  assert.equal(s.step, "review");
  assert.deepEqual(s.branches, ["Việc 1", "Việc 2", "Việc 3"]);
  assert.equal(calls.length, 0);
  s = await runFirstMap(s, { type: "CONFIRM" }, services);
  assert.equal(s.step, "done");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].centerName, "Kế hoạch tuần");
  const again = await runFirstMap(s, { type: "CONFIRM" }, services);
  assert.equal(again.step, "done");
  assert.equal(calls.length, 1);
});

test("QA F: NEXT at center/branches only drafts (apply never runs); CANCEL after step 2 leaves no apply; branches are exactly user-entered", async () => {
  const { services, calls } = fakeServices();
  let s = await runFirstMap(INITIAL_FIRST_MAP, { type: "START" }, services);
  s = await runFirstMap(s, { type: "PICK_GOAL", goal: "plan" }, services);
  s = await runFirstMap(s, { type: "NEXT", name: "Kế hoạch QA F" }, services);
  assert.equal(s.step, "branches");
  assert.equal(calls.length, 0);
  const cancelled = await runFirstMap(s, { type: "CANCEL" }, services);
  assert.deepEqual(cancelled, INITIAL_FIRST_MAP);
  assert.equal(calls.length, 0);
  // Only branches the user actually entered survive to review — an explicit
  // empty list must not fall back to any suggested branch names.
  let s2 = await runFirstMap(s, { type: "NEXT", branches: ["Việc 1"] }, services);
  assert.deepEqual(s2.branches, ["Việc 1"]);
  assert.equal(calls.length, 0);
  let s3 = await runFirstMap(INITIAL_FIRST_MAP, { type: "START" }, services);
  s3 = await runFirstMap(s3, { type: "PICK_GOAL", goal: "plan" }, services);
  s3 = await runFirstMap(s3, { type: "NEXT", name: "X" }, services);
  s3 = await runFirstMap(s3, { type: "NEXT", branches: [] }, services);
  assert.deepEqual(s3.branches, []);
});

test("wrong-step events are no-ops", async () => {
  const { services, calls } = fakeServices();
  assert.deepEqual(await runFirstMap(INITIAL_FIRST_MAP, { type: "NEXT" }, services), INITIAL_FIRST_MAP);
  assert.deepEqual(await runFirstMap(INITIAL_FIRST_MAP, { type: "CONFIRM" }, services), INITIAL_FIRST_MAP);
  assert.deepEqual(await runFirstMap(INITIAL_FIRST_MAP, { type: "RETRY" }, services), INITIAL_FIRST_MAP);
  assert.equal(calls.length, 0);
});

test("BACK walks history with a bound; CANCEL resets from any step", async () => {
  const { services } = fakeServices();
  let s = await toReview(services);
  s = await runFirstMap(s, { type: "BACK" }, services);
  assert.equal(s.step, "branches");
  s = await runFirstMap(s, { type: "BACK" }, services);
  assert.equal(s.step, "center");
  s = await runFirstMap(s, { type: "BACK" }, services);
  assert.equal(s.step, "goal");
  s = await runFirstMap(s, { type: "BACK" }, services);
  assert.equal(s.step, "idle");
  const stuck = await runFirstMap(s, { type: "BACK" }, services);
  assert.equal(stuck.step, "idle");
  const cancelled = await runFirstMap(await toReview(services), { type: "CANCEL" }, services);
  assert.deepEqual(cancelled, INITIAL_FIRST_MAP);
});

test("service failure → failed → RETRY → review → CONFIRM done, applyId stable, history not duplicated", async () => {
  const { services, calls } = fakeServices({ failTimes: 1 });
  let s = await toReview(services);
  const histLen = s.history.length;
  s = await runFirstMap(s, { type: "CONFIRM" }, services);
  assert.equal(s.step, "failed");
  const failedApplyId = s.applyId;
  assert.ok(failedApplyId);
  s = await runFirstMap(s, { type: "RETRY" }, services);
  assert.equal(s.step, "review");
  assert.equal(s.history.length, histLen);
  s = await runFirstMap(s, { type: "CONFIRM" }, services);
  assert.equal(s.step, "done");
  assert.equal(s.applyId, failedApplyId);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].applyId, calls[1].applyId);
});

test("busy state ignores further events; timeout lands in failed", async () => {
  const { services } = fakeServices({ delayMs: 40 });
  const review = await toReview(services);
  const busy = { ...review, busy: true };
  assert.equal(await runFirstMap(busy, { type: "CONFIRM" }, services), busy);
  const slow = { ...services, timeoutMs: 5 };
  const slowReview = await toReview(slow);
  const failed = await runFirstMap(slowReview, { type: "CONFIRM" }, slow);
  assert.equal(failed.step, "failed");
});

test("restore: corrupt/wrong version/unknown step/review → idle with reset flag; valid round-trips", async () => {
  assert.deepEqual(restoreFirstMap("{bad"), { state: INITIAL_FIRST_MAP, reset: true });
  assert.deepEqual(restoreFirstMap(JSON.stringify({ v: 2, state: INITIAL_FIRST_MAP })), {
    state: INITIAL_FIRST_MAP,
    reset: true,
  });
  assert.equal(restoreFirstMap(JSON.stringify({ v: 1, state: { step: "checking" } })).reset, true);
  const reviewState = { ...INITIAL_FIRST_MAP, step: "review", goal: "learn" };
  const restoredReview = restoreFirstMap(serializeFirstMap(reviewState));
  assert.equal(restoredReview.reset, true);
  assert.equal(restoredReview.state.step, "idle");
  const { services } = fakeServices();
  const mid = await runFirstMap(
    await runFirstMap(INITIAL_FIRST_MAP, { type: "START" }, services),
    { type: "PICK_GOAL", goal: "ideas" },
    services,
  );
  const ok = restoreFirstMap(serializeFirstMap(mid));
  assert.equal(ok.reset, false);
  assert.equal(ok.state.step, "center");
  assert.equal(ok.state.goal, "ideas");
  assert.equal(ok.state.busy, undefined);
  assert.deepEqual(restoreFirstMap(null), { state: INITIAL_FIRST_MAP, reset: false });
});

test("parseCommand accepts only ≤2-token commands after folding", () => {
  assert.equal(parseCommand("hủy"), "CANCEL");
  assert.equal(parseCommand("Cancel now"), "CANCEL");
  assert.equal(parseCommand("THOÁT"), "CANCEL");
  assert.equal(parseCommand("stop"), "CANCEL");
  assert.equal(parseCommand("quay lại"), "BACK");
  assert.equal(parseCommand("back"), "BACK");
  assert.equal(parseCommand("trợ giúp"), "HELP");
  assert.equal(parseCommand("help"), "HELP");
  assert.equal(parseCommand("hãy hủy lần này"), null);
  assert.equal(parseCommand("một câu dài hơn hai từ để hỏi"), null);
  assert.equal(parseCommand(""), null);
  assert.equal(parseCommand("   "), null);
});
