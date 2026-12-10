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

test("candidates exclude linked fileIds; id8 matching one local entry is a manual-link candidate (ADR 0090 Dec.3)", () => {
  const files = [f("1", "a-abcd1234.json"), f("2", "b-wxyz9876.json"), f("3", "c.json"), f("4", "notes.txt")];
  const out = findUnlinkedDriveFiles(files, ["abcd1234-xxxx"], new Set(["2"]));
  assert.deepEqual(out.map((c) => c.id), ["1", "3"]);
  const manual = out.find((c) => c.id === "1");
  assert.equal(manual.match, "id8-local");
  assert.equal(manual.localEntryId, "abcd1234-xxxx");
});

test("appProperties full entryId wins: local excluded, unknown preserved, ambiguous id8 never auto-links", () => {
  const withProps = (id, name, entryId) => ({ ...f(id, name), appProperties: { kwanmindEntryId: entryId } });
  const files = [
    withProps("1", "a-xxxx0001.json", "local-full-id"),
    withProps("2", "b-yyyy0002.json", "brand-new-full-id"),
    f("3", "c-shared99.json"),
  ];
  const out = findUnlinkedDriveFiles(files, ["local-full-id", "shared99-one", "shared99-two"], new Set());
  assert.deepEqual(out.map((c) => [c.id, c.match]), [["2", "entryId"], ["3", "id8-ambiguous"]]);
  assert.equal(out[0].entryId, "brand-new-full-id");
  assert.equal(out[1].localEntryId, undefined);
});

test("newest first; duplicate fileIds collapsed", () => {
  const files = [f("1", "a-11111111.json", "2026-01-01T00:00:00Z"), f("1", "a-11111111.json"), f("2", "b-22222222.json", "2026-02-01T00:00:00Z")];
  assert.deepEqual(findUnlinkedDriveFiles(files, [], new Set()).map((c) => c.id), ["2", "1"]);
});
