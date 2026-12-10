import { test } from "node:test";
import assert from "node:assert/strict";
import { pickVoice, SpeechQueue, normalizeRate, TTS_RATES } from "./engine.ts";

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
test("pause keeps queue position and resumes without cancel/new utterance", () => {
  const spoken = []; let pausedFlag = false, cancels = 0;
  const synth = { speak:(u)=>spoken.push(u), cancel:()=>{cancels++;}, getVoices:()=>voices, pause:()=>{pausedFlag=true;}, resume:()=>{pausedFlag=false;}, get paused(){return pausedFlag;} };
  const q = new SpeechQueue(synth, mk);
  q.start([{id:1,lang:"vi-VN",text:"a"},{id:2,lang:"ja-JP",text:"b"}]);
  assert.equal(q.pause(), true); assert.equal(q.paused, true);
  assert.equal(q.activeCount, 2); assert.equal(cancels, 1, "only start() cancels the empty queue; pause adds none"); assert.equal(spoken.length, 1);
  assert.equal(q.resume(), true); assert.equal(q.paused, false); assert.equal(spoken.length, 1);
  spoken[0].onend?.(); assert.equal(spoken.length, 2);
  q.pause(); q.stop(); assert.equal(q.paused, false); assert.equal(q.speaking, false);
});
test("pause honest: synth.paused stays false -> false, no fake state", () => {
  const spoken = [];
  const synth = { speak:(u)=>spoken.push(u), cancel:()=>{}, getVoices:()=>voices, pause:()=>{}, resume:()=>{}, paused:false };
  const q = new SpeechQueue(synth, mk);
  q.start([{id:1,lang:"vi-VN",text:"a"}]);
  assert.equal(q.pause(), false); assert.equal(q.paused, false);
});
test("rate applies from next utterance; normalizeRate", () => {
  assert.deepEqual([...TTS_RATES], [0.75,1,1.25,1.5]);
  assert.equal(normalizeRate(2), 1); assert.equal(normalizeRate("x"), 1); assert.equal(normalizeRate(1.25), 1.25);
  const spoken = []; let rate = 1;
  const q = new SpeechQueue(fakeSynth(spoken), mk, undefined, () => rate);
  q.start([{id:1,lang:"vi-VN",text:"a"},{id:2,lang:"ja-JP",text:"b"}]);
  assert.equal(spoken[0].rate, 1);
  rate = 1.5; spoken[0].onend?.();
  assert.equal(spoken[0].rate, 1);
  assert.equal(spoken[1].rate, 1.5);
});
