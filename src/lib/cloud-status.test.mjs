import assert from "node:assert/strict";
import { test } from "node:test";
import { deriveCloudStatus } from "./cloud-status.ts";

const rec = { backend: "fsa", content: "TRACE" };
const base = { supported: true, rec, serialized: "TRACE", saving: false, lastErrorKind: null, relogin: false };

test("cloud status: unlinked when there is no record", () => {
  assert.equal(deriveCloudStatus({ ...base, rec: null }), "unlinked");
});

test("cloud status: clean when the serialised map matches the trace", () => {
  assert.equal(deriveCloudStatus(base), "clean");
});

test("cloud status: dirty when the serialised map differs from the trace", () => {
  assert.equal(deriveCloudStatus({ ...base, serialized: "CHANGED" }), "dirty");
});

test("cloud status: saving outranks dirty and clean", () => {
  assert.equal(deriveCloudStatus({ ...base, saving: true, serialized: "CHANGED" }), "saving");
  assert.equal(deriveCloudStatus({ ...base, saving: true, rec: null }), "saving");
});

test("cloud status: a failed save outranks dirty until the next edit clears it", () => {
  assert.equal(deriveCloudStatus({ ...base, serialized: "CHANGED", lastErrorKind: "error" }), "failed");
  assert.equal(deriveCloudStatus({ ...base, rec: null, lastErrorKind: "error" }), "failed");
});

test("cloud status: unsupported when the backend cannot be used and nothing is linked", () => {
  assert.equal(deriveCloudStatus({ ...base, supported: false, rec: null }), "unsupported");
  assert.equal(deriveCloudStatus({ ...base, supported: false, rec: null, serialized: "X" }), "unsupported");
});

test("cloud status: an existing link stays clean/dirty even if support flips", () => {
  assert.equal(deriveCloudStatus({ ...base, supported: false }), "clean");
  assert.equal(deriveCloudStatus({ ...base, supported: false, serialized: "X" }), "dirty");
});

test("cloud status: newer-on-cloud (ADR 0090 Dec.5) outranks clean and dirty, not saving/relogin/failed", () => {
  const driveRec = { backend: "drive", content: "TRACE" };
  assert.equal(deriveCloudStatus({ ...base, rec: driveRec, newerOnCloud: true }), "newer");
  assert.equal(deriveCloudStatus({ ...base, rec: driveRec, serialized: "X", newerOnCloud: true }), "newer");
  assert.equal(deriveCloudStatus({ ...base, rec: driveRec, newerOnCloud: true, saving: true }), "saving");
  assert.equal(deriveCloudStatus({ ...base, rec: driveRec, newerOnCloud: true, relogin: true }), "relogin");
  assert.equal(deriveCloudStatus({ ...base, rec: driveRec, newerOnCloud: true, lastErrorKind: "error" }), "failed");
  assert.equal(deriveCloudStatus({ ...base, rec: null, newerOnCloud: true }), "unlinked");
});

test("cloud status: relogin-needed outranks failed, dirty and unsupported", () => {
  const driveRec = { backend: "drive", content: "TRACE" };
  assert.equal(deriveCloudStatus({ ...base, rec: driveRec, relogin: true }), "relogin");
  assert.equal(deriveCloudStatus({ ...base, rec: driveRec, serialized: "X", lastErrorKind: "error", relogin: true }), "relogin");
  assert.equal(deriveCloudStatus({ ...base, rec: driveRec, lastErrorKind: "relogin" }), "relogin");
  assert.equal(deriveCloudStatus({ ...base, rec: null, supported: false, relogin: true }), "relogin");
});
