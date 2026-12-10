import { test } from "node:test";
import assert from "node:assert/strict";
import { pickVoice, SpeechQueue } from "./engine.ts";

const voices = [{ lang: "en-US", default: true }, { lang: "ja-JP" }, { lang: "vi-VN" }];

test("pickVoice: exact > prefix > default > null", () => {
  assert.equal(pickVoice(voices, "ja-JP")?.lang, "ja-JP");
  assert.equal(pickVoice(voices, "ja")?.lang, "ja-JP");
  assert.equal(pickVoice(voices, "fr-FR")?.lang, "en-US");
  assert.equal(pickVoice([{ lang: "en-US" }], "ja-JP"), null);
});

function fakeSynth(spoken) {
  return { speak: (u) => spoken.push(u), cancel: () => {}, getVoices: () => voices };
}
const mk = (text, lang) => ({ text, lang });

test("queue speaks one utterance at a time, bấm lại (stop) cancels pending", () => {
  const spoken = [];
  const q = new SpeechQueue(fakeSynth(spoken), mk);
  q.start([{ id: 1, lang: "vi", text: "a" }, { id: 2, lang: "ja-JP", text: "b" }]);
  assert.equal(spoken.length, 1);
  assert.equal(q.speaking, true);
  q.stop();
  spoken[0].onend?.();
  assert.equal(spoken.length, 1, "stale onend must not advance after stop");
  assert.equal(q.speaking, false);
});

test("queue reports speaking transitions (start/stop/natural end/no-voice)", () => {
  const spoken = [];
  const events = [];
  const q = new SpeechQueue(fakeSynth(spoken), mk, (s) => events.push(s));
  q.start([{ id: 1, lang: "vi", text: "a" }]);
  assert.deepEqual(events, [true]);
  q.stop();
  assert.deepEqual(events, [true, false]);
  const q2 = new SpeechQueue({ speak: () => {}, cancel: () => {}, getVoices: () => [] }, mk, (s) => events.push(s));
  q2.start([{ id: 1, lang: "vi", text: "a" }]);
  assert.equal(q2.speaking, false);
  assert.deepEqual(events, [true, false, true, false]);
});

test("queue advances on end and skips items with no matching voice", () => {
  const spoken = [];
  const q = new SpeechQueue(fakeSynth(spoken), mk);
  q.start([{ id: 1, lang: "vi-VN", text: "a" }, { id: 2, lang: "ja-JP", text: "b" }]);
  spoken[0].onend?.();
  assert.equal(spoken.length, 2);
  assert.equal(spoken[1].text, "b");
  spoken[1].onend?.();
  assert.equal(q.speaking, false);
});
