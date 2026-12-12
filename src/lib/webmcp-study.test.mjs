import assert from "node:assert/strict";
import { test } from "node:test";
import {blankState} from "./sample.ts";
import {addTopic} from "./mindmap.ts";
import { applySyncBilingualTopics, applyStudyConfig } from "./webmcp-study.ts";
import { parseStoredPomodoro } from "../features/pomodoro/storage.ts";
import { WEBMCP_MAX_ITEMS, WEBMCP_MAX_TEXT } from "./webmcp.ts";

function tree() {
  let s = blankState("vi");
  const a = addTopic(s, 1, "vi", "A"); s = a.state;
  return { s, A: a.id };
}
const byId = (s, id) => s.nodes.find((n) => n.id === id);

test("sync: applies supplied LangMap + vi/en conveniences to existing topics only, input untouched", () => {
  const { s, A } = tree();
  const r = applySyncBilingualTopics(s, { items: [{ topicId: A, titleEn: "Alpha", definition: { vi: "định nghĩa", en: "def en" } }] });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(byId(r.state, A).text.en, "Alpha");
  assert.equal(byId(r.state, A).text.vi, "A");
  assert.equal(byId(r.state, A).def.en, "def en");
  assert.ok(r.state.langs.includes("en"));
  assert.equal(byId(s, A).text.en, undefined);
  assert.deepEqual(r.affectedTopicIds, [A]);
});

test("sync: fake/duplicate/non-integer ids, empty supply, conflicts, over-cap — ok:false, nothing applied", () => {
  const { s, A } = tree();
  for (const input of [
    { items: [{ topicId: 9999, titleEn: "x" }] },
    { items: [{ topicId: A, titleEn: "x" }, { topicId: A, titleVi: "y" }] },
    { items: [{ topicId: "A", titleEn: "x" }] },
    { items: [{ topicId: A }] },
    { items: [{ topicId: A, titleEn: "  " }] },
    { items: [{ topicId: A, text: { en: "one" }, titleEn: "two" }] },
    { items: [{ topicId: A, titleEn: "x".repeat(WEBMCP_MAX_TEXT + 1) }] },
    { items: Array.from({ length: WEBMCP_MAX_ITEMS + 1 }, () => ({ topicId: A, titleEn: "x" })) },
    { items: [] }, {},
  ]) {
    const r = applySyncBilingualTopics(s, input);
    assert.equal(r.ok, false, JSON.stringify(input).slice(0, 120));
  }
  // A partially-valid call applies nothing.
  const mixed = applySyncBilingualTopics(s, { items: [{ topicId: A, titleEn: "Alpha" }, { topicId: 9999, titleEn: "x" }] });
  assert.equal(mixed.ok, false);
  assert.equal(byId(s, A).text.en, undefined);
});

const snap = () => ({
  featuresEnabled: {},
  pomodoro: parseStoredPomodoro(null),
  dueRemindersEnabled: false,
});

test("configure: real pomodoro fields within engine bounds + real toggles", () => {
  const r = applyStudyConfig(snap(), { pomodoroEnabled: true, dueRemindersEnabled: true, pomodoro: { workMin: 50, breakMin: 15, sound: false } });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.snapshot.pomodoro.settings.workMin, 50);
  assert.equal(r.snapshot.pomodoro.settings.breakMin, 15);
  assert.equal(r.snapshot.pomodoro.settings.sound, false);
  assert.equal(r.snapshot.pomodoro.settings.vibrate, false); // keeps default
  assert.equal(r.snapshot.featuresEnabled.pomodoro, true);
  assert.equal(r.snapshot.featuresEnabled["due-reminders"], true);
  assert.equal(r.snapshot.dueRemindersEnabled, true);
});

test("configure: out-of-range / unknown / empty rejected, never clamped or invented", () => {
  for (const input of [
    { pomodoro: { workMin: 5 } }, { pomodoro: { workMin: 51 } }, { pomodoro: { workMin: 25.5 } },
    { pomodoro: { breakMin: 0 } }, { pomodoro: { breakMin: 16 } },
    { pomodoro: { sound: "yes" } }, { pomodoro: { focusMinutes: 30 } },
    { pomodoroEnabled: "yes" }, {}, null,
  ]) {
    const r = applyStudyConfig(snap(), input);
    assert.equal(r.ok, false, JSON.stringify(input));
  }
});

test("configure: disabling clears the feature key; settings change while pomodoro loaded is rejected", () => {
  const on = snap(); on.featuresEnabled = { pomodoro: true, tts: true };
  const off = applyStudyConfig(on, { pomodoroEnabled: false });
  assert.equal(off.ok, true);
  assert.equal(off.snapshot.featuresEnabled.pomodoro, undefined);
  assert.equal(off.snapshot.featuresEnabled.tts, true);
  const loaded = applyStudyConfig(snap(), { pomodoro: { workMin: 30 } }, { pomodoroLoaded: true });
  assert.equal(loaded.ok, false);
  assert.match(loaded.error, /loaded\/open/);
  const same = applyStudyConfig(snap(), { pomodoro: { workMin: 25 } }, { pomodoroLoaded: true });
  assert.equal(same.ok, true); // no-op edit of current value is not a change
});
