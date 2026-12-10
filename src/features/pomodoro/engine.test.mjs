import assert from "node:assert/strict";
import { test } from "node:test";
import {
  adjustBreakMin,
  adjustWorkMin,
  formatClock,
  initialTimer,
  pause,
  remainingMs,
  resetTimer,
  resume,
  startWork,
  tick,
} from "./engine.ts";
import { appendSession, countSessionsFor, lastSessionFor, parseStoredPomodoro, totalMinutesFor } from "./storage.ts";

const settings = { workMin: 25, breakMin: 5, sound: true, vibrate: false };
const topic = { id: 7, text: "Chủ đề bảy" };
const t0 = 1_000_000;

test("work advances to break then idle by end timestamps, recording one session", () => {
  const started = startWork(initialTimer(), settings, t0, topic);
  assert.equal(started.phase, "work");
  assert.equal(started.endsAt, t0 + 25 * 60_000);
  assert.equal(remainingMs(started, t0 + 10 * 60_000), 15 * 60_000);

  const mid = tick(started, settings, t0 + 10 * 60_000);
  assert.equal(mid.timer, started);
  assert.deepEqual(mid.completed, []);

  const atBreak = tick(started, settings, t0 + 25 * 60_000);
  assert.equal(atBreak.finishedWork, true);
  assert.equal(atBreak.timer.phase, "break");
  assert.equal(atBreak.timer.endsAt, t0 + 30 * 60_000);
  assert.deepEqual(atBreak.completed, [{ topicId: 7, endedAt: t0 + 25 * 60_000, workMin: 25 }]);

  const again = tick(atBreak.timer, settings, t0 + 26 * 60_000);
  assert.deepEqual(again.completed, []);

  const atIdle = tick(atBreak.timer, settings, t0 + 30 * 60_000);
  assert.equal(atIdle.finishedBreak, true);
  assert.equal(atIdle.timer.phase, "idle");
  assert.equal(atIdle.timer.pendingDoneTopicId, 7);
});

test("a long sleep past both phases still records the work session exactly once", () => {
  const started = startWork(initialTimer(), settings, t0, topic);
  const later = tick(started, settings, t0 + 90 * 60_000);
  assert.equal(later.completed.length, 1);
  assert.equal(later.timer.phase, "idle");
});

test("pause keeps the remaining time and resume re-arms the end timestamp", () => {
  const started = startWork(initialTimer(), settings, t0, topic);
  const paused = pause(started, t0 + 5 * 60_000);
  assert.equal(paused.paused, true);
  assert.equal(paused.remainingMs, 20 * 60_000);
  assert.equal(remainingMs(paused, t0 + 50 * 60_000), 20 * 60_000);
  const stillPaused = tick(paused, settings, t0 + 60 * 60_000);
  assert.equal(stillPaused.timer.phase, "work");

  const resumed = resume(paused, t0 + 60 * 60_000);
  assert.equal(resumed.endsAt, t0 + 80 * 60_000);
  const done = tick(resumed, settings, t0 + 80 * 60_000);
  assert.equal(done.completed.length, 1);
});

test("reset returns to idle and clears the topic", () => {
  const started = startWork(initialTimer(), settings, t0, topic);
  const reset = resetTimer(started);
  assert.equal(reset.phase, "idle");
  assert.equal(reset.topicId, null);
  assert.equal(reset.pendingDoneTopicId, null);
});

test("steppers clamp to their ranges and are refused while a session runs", () => {
  const idle = initialTimer();
  assert.equal(adjustWorkMin(settings, idle, 5).workMin, 30);
  assert.equal(adjustWorkMin({ ...settings, workMin: 50 }, idle, 5).workMin, 50);
  assert.equal(adjustWorkMin({ ...settings, workMin: 10 }, idle, -5).workMin, 10);
  assert.equal(adjustBreakMin(settings, idle, -5).breakMin, 1);
  assert.equal(adjustBreakMin({ ...settings, breakMin: 15 }, idle, 5).breakMin, 15);

  const running = startWork(idle, settings, t0, topic);
  assert.equal(adjustWorkMin(settings, running, 5), settings);
  assert.equal(adjustBreakMin(settings, running, 5), settings);
  const paused = pause(running, t0 + 60_000);
  assert.equal(adjustWorkMin(settings, paused, 5), settings);
});

test("clock formatting uses mm:ss with ceiling seconds", () => {
  assert.equal(formatClock(0), "00:00");
  assert.equal(formatClock(999), "00:01");
  assert.equal(formatClock(61_000), "01:01");
  assert.equal(formatClock(25 * 60_000), "25:00");
});

test("stored data resets on corrupt or wrong-version values and clamps settings", () => {
  assert.deepEqual(parseStoredPomodoro(null).settings, { workMin: 25, breakMin: 5, sound: true, vibrate: false });
  assert.equal(parseStoredPomodoro("nope").sessions.length, 0);
  assert.equal(parseStoredPomodoro({ v: 2, settings, sessions: [] }).settings.workMin, 25);
  const clamped = parseStoredPomodoro({
    v: 1,
    settings: { workMin: 999, breakMin: 0, sound: "x", vibrate: 1 },
    sessions: [{ topicId: 3, endedAt: 5, workMin: 25 }, { nope: true }],
  });
  assert.equal(clamped.settings.workMin, 50);
  assert.equal(clamped.settings.breakMin, 1);
  assert.equal(clamped.settings.sound, true);
  assert.equal(clamped.sessions.length, 1);
});

test("sessions are capped at the most recent 500 and counted per topic", () => {
  let sessions = [];
  for (let i = 0; i < 520; i += 1) sessions = appendSession(sessions, { topicId: i % 2 ? 1 : 2, endedAt: i, workMin: 25 });
  assert.equal(sessions.length, 500);
  assert.equal(sessions[0].endedAt, 20);
  assert.equal(countSessionsFor(sessions, 1), 250);
  assert.equal(countSessionsFor(sessions, null), 0);
});

test("last session and total minutes are per topic, null/0 when none", () => {
  const sessions = [
    { topicId: 1, endedAt: 100, workMin: 25 },
    { topicId: 2, endedAt: 900, workMin: 50 },
    { topicId: 1, endedAt: 300, workMin: 10 },
  ];
  assert.equal(lastSessionFor(sessions, 1).endedAt, 300);
  assert.equal(lastSessionFor(sessions, 99), null);
  assert.equal(lastSessionFor(sessions, null), null);
  assert.equal(totalMinutesFor(sessions, 1), 35);
  assert.equal(totalMinutesFor(sessions, null), 0);
});
