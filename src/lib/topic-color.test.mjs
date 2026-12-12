// ADR 0097 slice 12: direct tests for ./topic-color.ts (extracted verbatim
// from ./mindmap.ts). The barrel re-export must stay identical.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  TOPIC_COLOR_IDS as DIRECT_IDS,
  DEFAULT_TOPIC_COLOR as DIRECT_DEFAULT,
  normalizeTopicColor as directNormalize,
  topicColorsInState as directCounts,
  topicColorDimmedIds as directDimmed,
  stateHasTopicColor as directHas,
} from "./topic-color.ts";
import {TOPIC_COLOR_IDS as BARREL_IDS, DEFAULT_TOPIC_COLOR as BARREL_DEFAULT, normalizeTopicColor as barrelNormalize, topicColorsInState as barrelCounts, topicColorDimmedIds as barrelDimmed, stateHasTopicColor as barrelHas} from "./topic-color.ts";
import {blankState} from "./sample.ts";
import {addTopic} from "./mindmap.ts";

function buildState() {
  let s = blankState("en");
  const a = addTopic(s, 1, "en", "A"); s = a.state;
  const b = addTopic(s, 1, "en", "B"); s = b.state;
  const a1 = addTopic(s, a.id, "en", "A1"); s = a1.state;
  s.nodes.find((n) => n.id === a.id).color = "mint";
  s.nodes.find((n) => n.id === b.id).color = "blush";
  return { s, a, b, a1 };
}

test("slice12: barrel re-export is identical to direct topic-color module", () => {
  assert.equal(DIRECT_DEFAULT, "neutral");
  assert.equal(BARREL_DEFAULT, DIRECT_DEFAULT);
  assert.deepEqual([...BARREL_IDS], [...DIRECT_IDS]);
  assert.deepEqual([...DIRECT_IDS], ["mint", "blush", "lavender", "horn", "neutral"]);
  assert.equal(barrelNormalize, directNormalize);
  assert.equal(barrelCounts, directCounts);
  assert.equal(barrelDimmed, directDimmed);
  assert.equal(barrelHas, directHas);
});

test("slice12: normalizeTopicColor direct", () => {
  assert.equal(directNormalize("mint"), "mint");
  assert.equal(directNormalize("#ff0000"), "neutral");
  assert.equal(directNormalize("neon-unknown"), "neutral");
  assert.equal(directNormalize(undefined), "neutral");
  assert.equal(directNormalize(null), "neutral");
  assert.equal(directNormalize(42), "neutral");
});

test("slice12: counts/dimmed/has direct", () => {
  const { s, a, b, a1 } = buildState();
  assert.deepEqual(directCounts(s).colors, ["mint", "blush", "neutral"]);
  assert.equal(directCounts(s).counts.mint, 1);
  assert.equal(directHas(s, "mint"), true);
  assert.equal(directHas(s, "horn"), false);
  const dim = directDimmed(s, "mint");
  assert.equal(dim.has(1), false);
  assert.equal(dim.has(a.id), false);
  assert.equal(dim.has(a1.id), true);
  assert.equal(dim.has(b.id), true);
  assert.equal(directDimmed(s, null).size, 0);
});
