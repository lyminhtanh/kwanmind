import assert from "node:assert/strict";
import { test } from "node:test";
import { findUnlinkedDriveFiles, id8FromDriveFileName, id8OfEntryId } from "./discover.ts";

const f = (id, name, modifiedTime = "2026-01-01T00:00:00Z") => ({ id, name, mimeType: "application/json", size: 1, modifiedTime });

test("id8 helpers mirror driveFileNameFor", () => {
  assert.equal(id8OfEntryId("abcd1234-efgh"), "abcd1234");
  assert.equal(id8OfEntryId("ab"), "ab000000");
  assert.equal(id8FromDriveFileName("my-map-abcd1234.json"), "abcd1234");
  assert.equal(id8FromDriveFileName("plain.json"), null);
});

test("candidates exclude linked fileIds and files matching a local entry id8", () => {
  const files = [f("1", "a-abcd1234.json"), f("2", "b-wxyz9876.json"), f("3", "c.json"), f("4", "notes.txt")];
  const out = findUnlinkedDriveFiles(files, ["abcd1234-xxxx"], new Set(["2"]));
  assert.deepEqual(out.map((c) => c.id), ["3"]);
});

test("newest first; duplicate fileIds collapsed", () => {
  const files = [f("1", "a-11111111.json", "2026-01-01T00:00:00Z"), f("1", "a-11111111.json"), f("2", "b-22222222.json", "2026-02-01T00:00:00Z")];
  assert.deepEqual(findUnlinkedDriveFiles(files, [], new Set()).map((c) => c.id), ["2", "1"]);
});
