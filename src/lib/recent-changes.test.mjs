import { test } from "node:test";
import assert from "node:assert/strict";
import {
  RECENT_CHANGES,
  RECENT_CHANGES_SEEN_KEY,
  formatRecentChangeDate,
  groupRecentChanges,
  parseRecentChangesSeen,
  recentChangesSeenStamp,
  recentChangesStamp,
  serializeRecentChangesSeen,
  shouldShowRecentChanges,
} from "./recent-changes.ts";

test("e2e seed-state stamp tracks package version (ADR 0113)", async () => {
  const { readFileSync } = await import("node:fs");
  const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
  const seed = JSON.parse(readFileSync(new URL("../../e2e/seed-state.json", import.meta.url), "utf8"));
  const entry = seed.origins[0].localStorage.find((e) => e.name === RECENT_CHANGES_SEEN_KEY);
  assert.equal(parseRecentChangesSeen(entry?.value ?? null), recentChangesSeenStamp(pkg.version));
});

test("seen key is device-local and versioned", () => {
  assert.equal(RECENT_CHANGES_SEEN_KEY, "kwanmind.recentChanges.seen.v1");
});

test("never auto-shows: unseen, same stamp, or version bump all stay closed", () => {
  assert.equal(shouldShowRecentChanges(null, "1.2.0"), true);
assert.equal(shouldShowRecentChanges("1.2.0", "1.2.0"), false);
assert.equal(shouldShowRecentChanges(" 1.2.0 ", "1.2.0"), false);
assert.equal(shouldShowRecentChanges("1.1.0", "1.2.0"), true);
assert.equal(shouldShowRecentChanges("1.2.0 (abc1234)", "1.2.0 (def5678)"), false);
assert.equal(shouldShowRecentChanges("", ""), false);
// Audit A-1/B-1: never before onboarding settles, even when unseen.
assert.equal(shouldShowRecentChanges(null, "1.2.0", false), false);
assert.equal(shouldShowRecentChanges("1.1.0", "1.2.0", false), false);

assert.equal(parseRecentChangesSeen(serializeRecentChangesSeen("1.2.0")), "1.2.0");
  assert.equal(parseRecentChangesSeen(null), null);
  assert.equal(parseRecentChangesSeen("not json"), null);
  assert.equal(parseRecentChangesSeen('{"stamp":""}'), null);
  assert.equal(parseRecentChangesSeen('{"other":1}'), null);
});

test("seen stamp includes build only when present", () => {
  assert.equal(recentChangesSeenStamp("1.2.0"), "1.2.0");
  assert.equal(recentChangesSeenStamp("1.2.0", ""), "1.2.0");
  assert.equal(recentChangesSeenStamp("1.2.0", "a1194b0"), "1.2.0 (a1194b0)");
});

test("footer stamp format matches the reference dialog", () => {
  assert.equal(
    recentChangesStamp({ version: "1.2.0", build: "a1194b0", dateISO: "2026-12-12" }),
    "Kwanmind · v1.2.0 (a1194b0) · 12/12/2026",
  );
  assert.equal(
    recentChangesStamp({ version: "1.2.0", dateISO: "2026-12-11" }),
    "Kwanmind · v1.2.0 · 11/12/2026",
  );
});

test("date format DD/MM/YYYY with passthrough on invalid input", () => {
  assert.equal(formatRecentChangeDate("2026-12-12"), "12/12/2026");
  assert.equal(formatRecentChangeDate("junk"), "junk");
});

test("grouping splits feature/fix and preserves order; every entry has both languages", () => {
  const g = groupRecentChanges();
  assert.equal(g.feature.length + g.fix.length, RECENT_CHANGES.length);
  assert.ok(g.feature.length > 0 && g.fix.length > 0);
  assert.ok(g.feature.every((e) => e.kind === "feature"));
  assert.ok(g.fix.every((e) => e.kind === "fix"));
  for (const e of RECENT_CHANGES) {
    assert.match(e.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(e.textVI.trim(), "VI text present");
    assert.ok(e.textEN.trim(), "EN text present");
  }
  const custom = [
    { date: "2026-01-01", kind: "fix", textVI: "a", textEN: "a" },
    { date: "2026-01-02", kind: "feature", textVI: "b", textEN: "b" },
  ];
  assert.deepEqual(groupRecentChanges(custom).feature.map((e) => e.textVI), ["b"]);
  assert.deepEqual(groupRecentChanges(custom).fix.map((e) => e.textVI), ["a"]);
});
