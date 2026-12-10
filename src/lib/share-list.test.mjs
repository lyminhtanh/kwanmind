import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseShareList, addShareEntry, removeShareEntry, isShareEntryExpired,
  recordCreatedShareLink, forgetShareLink, SHARE_LIST_MAX,
} from "./share-list.ts";

const url = (n) => `https://example.test/kwanmind/#map=frag${n}`;
const entry = (n, extra = {}) => ({ id: `id${n}`, title: `Map ${n}`, createdAt: 1000 + n, url: url(n), ...extra });

test("parseShareList validates entries and drops junk", () => {
  assert.deepEqual(parseShareList(null), []);
  assert.deepEqual(parseShareList("not json"), []);
  assert.deepEqual(parseShareList("{}"), []);
  const raw = JSON.stringify([
    entry(1),
    { id: "", title: "X", createdAt: 1, url: url(2) },
    { id: "a", title: "  ", createdAt: 1, url: url(3) },
    { id: "b", title: "Y", createdAt: -1, url: url(4) },
    { id: "c", title: "Z", createdAt: 5, url: "https://x.test/nope" },
    { id: "d", title: "Exp", createdAt: 5, expiresAt: 9999, url: url(5) },
    { id: "e", title: "BadExp", createdAt: 5, expiresAt: "soon", url: url(6) },
  ]);
  const out = parseShareList(raw);
  assert.equal(out.length, 3);
  assert.equal(out[1].expiresAt, 9999);
  assert.equal(out[2].expiresAt, undefined);
});

test("addShareEntry prepends, dedupes by url, caps length", () => {
  let list = [entry(1), entry(2)];
  list = addShareEntry(list, entry(2, { id: "new2" }));
  assert.equal(list.length, 2);
  assert.equal(list[0].id, "new2");
  const many = Array.from({ length: SHARE_LIST_MAX + 5 }, (_, i) => entry(i));
  assert.equal(addShareEntry(many, entry(999)).length, SHARE_LIST_MAX);
});

test("removeShareEntry only removes the given id", () => {
  const list = removeShareEntry([entry(1), entry(2)], "id1");
  assert.deepEqual(list.map((e) => e.id), ["id2"]);
});

test("isShareEntryExpired respects optional expiresAt", () => {
  assert.equal(isShareEntryExpired(entry(1), 10_000), false);
  assert.equal(isShareEntryExpired(entry(1, { expiresAt: 500 }), 10_000), true);
  assert.equal(isShareEntryExpired(entry(1, { expiresAt: 500 }), 499), false);
});

function fakeStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, v),
    removeItem: (k) => m.delete(k),
  };
}

test("record + forget round-trip through storage", () => {
  const s = fakeStorage();
  const list = recordCreatedShareLink({ title: "Mine", createdAt: 123, url: url(1) }, s);
  assert.equal(list.length, 1);
  assert.ok(list[0].id);
  assert.deepEqual(forgetShareLink(list[0].id, s), []);
});
