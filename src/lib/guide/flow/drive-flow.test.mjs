import assert from "node:assert/strict";
import { test } from "node:test";
import { INITIAL_DRIVE, matchDriveIntent, runDrive } from "./drive-flow.ts";
import { loadDrive, saveDrive } from "./drive-storage.ts";

function fakeServices(overrides = {}) {
  const calls = [];
  return {
    calls,
    configured: () => true,
    originSupported: () => true,
    active: () => ({ linked: false, email: "" }),
    signIn: async () => { calls.push("signIn"); return "me@gmail.com"; },
    link: async () => { calls.push("link"); },
    disconnect: async () => { calls.push("disconnect"); },
    ...overrides,
  };
}

test("typing drive words opens the card intent, other messages do not", () => {
  assert.equal(matchDriveIntent("lưu vào drive"), true);
  assert.equal(matchDriveIntent("đồng bộ google drive"), true);
  assert.equal(matchDriveIntent("Google Drive là gì?"), true);
  assert.equal(matchDriveIntent("đồng bộ drive"), true);
  assert.equal(matchDriveIntent("làm sao lưu bản đồ?"), false);
  assert.equal(matchDriveIntent("đồng bộ bài sang máy khác?"), false);
});

test("open shows the confirm step with the current link state", async () => {
  const services = fakeServices({ active: () => ({ linked: true, email: "me@gmail.com" }) });
  const state = await runDrive(INITIAL_DRIVE, { type: "OPEN" }, services);
  assert.equal(state.step, "confirm");
  assert.equal(state.linked, true);
  assert.equal(state.email, "me@gmail.com");
});

test("connect signs in once then links and saves the current map", async () => {
  const services = fakeServices();
  let state = await runDrive(INITIAL_DRIVE, { type: "OPEN" }, services);
  state = await runDrive(state, { type: "CONNECT" }, services);
  assert.equal(state.step, "done");
  assert.equal(state.linked, true);
  assert.equal(state.email, "me@gmail.com");
  assert.deepEqual(services.calls, ["signIn", "link"]);
});

test("missing configuration or an unsupported origin fails before sign-in", async () => {
  const unconfigured = fakeServices({ configured: () => false, signIn: async () => { throw new Error("must not run"); } });
  let state = await runDrive(INITIAL_DRIVE, { type: "OPEN" }, unconfigured);
  state = await runDrive(state, { type: "CONNECT" }, unconfigured);
  assert.equal(state.step, "failed");
  assert.match(state.error, /chưa được cấu hình/);

  const preview = fakeServices({ originSupported: () => false, signIn: async () => { throw new Error("must not run"); } });
  state = await runDrive(INITIAL_DRIVE, { type: "OPEN" }, preview);
  state = await runDrive(state, { type: "CONNECT" }, preview);
  assert.equal(state.step, "failed");
  assert.match(state.error, /domain chính/);
});

test("a failed link can retry back to confirm, and disconnect unlinks", async () => {
  const failing = fakeServices({ link: async () => { throw new Error("mạng lỗi"); } });
  let state = await runDrive(INITIAL_DRIVE, { type: "OPEN" }, failing);
  state = await runDrive(state, { type: "CONNECT" }, failing);
  assert.equal(state.step, "failed");
  assert.equal(state.error, "mạng lỗi");
  state = await runDrive(state, { type: "RETRY" }, fakeServices());
  assert.equal(state.step, "confirm");
  assert.equal(state.error, "");

  const services = fakeServices({ active: () => ({ linked: true, email: "me@gmail.com" }) });
  state = await runDrive(INITIAL_DRIVE, { type: "OPEN" }, services);
  state = await runDrive(state, { type: "DISCONNECT" }, services);
  assert.equal(state.step, "confirm");
  assert.equal(state.linked, false);
  assert.equal(state.email, "");
  assert.deepEqual(services.calls, ["disconnect"]);
});

test("persisted drive state round-trips and corrupt state resets to idle", () => {
  const state = { v: 1, step: "confirm", linked: true, email: "me@gmail.com", error: "" };
  const loaded = loadDrive(saveDrive(state));
  assert.equal(loaded.reset, false);
  assert.deepEqual(loaded.state, state);
  assert.equal(loadDrive(null).reset, false);
  assert.equal(loadDrive(null).state.step, "idle");
  assert.equal(loadDrive("nope").reset, true);
  assert.equal(loadDrive("nope").state.step, "idle");
  assert.equal(loadDrive(JSON.stringify({ v: 2, step: "confirm", linked: true, email: "", error: "" })).reset, true);
  assert.equal(loadDrive(JSON.stringify({ v: 1, step: "bogus", linked: true, email: "", error: "" })).reset, true);
});
