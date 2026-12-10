import type { FeaturePorts } from "../../lib/features/ports";
import { SpeechQueue, normalizeRate, TTS_RATES, type SynthLike, type TtsRate, type UtteranceLike } from "./engine.ts";

export { TTS_RATES, normalizeRate };
export type { TtsRate };

export interface TtsController {
  toggle(): void;
  pauseToggle(): void;
  stop(): void;
  setRate(rate: number): void;
  get speaking(): boolean;
  get paused(): boolean;
  get pauseSupported(): boolean;
  get rate(): TtsRate;
  dispose(): void;
}

const MSG = {
  noVoice: { vi: "Không có giọng đọc phù hợp cho ngôn ngữ này.", en: "No matching voice for this language." },
  unsupported: { vi: "Trình duyệt không hỗ trợ đọc thành tiếng.", en: "This browser does not support read-aloud." },
  nothing: { vi: "Chủ đề này chưa có chữ để đọc.", en: "This topic has no text to read yet." },
  noTopic: { vi: "Hãy chọn một Chủ đề trước khi đọc to.", en: "Select a topic before reading aloud." },
} as const;

export const TTS_STORAGE_KEY = "kwanmind.tts.v1";

function loadRate(): TtsRate {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(TTS_STORAGE_KEY) : null;
    if (!raw) return 1;
    return normalizeRate((JSON.parse(raw) as { rate?: unknown }).rate);
  } catch { return 1; }
}
function saveRate(rate: TtsRate): void {
  try { if (typeof localStorage !== "undefined") localStorage.setItem(TTS_STORAGE_KEY, JSON.stringify({ rate })); } catch { /* device-local best effort */ }
}

function browserSynth(): SynthLike | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const s = window.speechSynthesis;
  return {
    speak: (u) => s.speak(u as SpeechSynthesisUtterance),
    cancel: () => s.cancel(),
    getVoices: () => s.getVoices().map((v) => ({ lang: v.lang, default: v.default, name: v.name })),
    pause: () => s.pause(),
    resume: () => s.resume(),
    get paused() { return s.paused; },
  };
}

export function createTtsController(ports: FeaturePorts, synthOverride?: SynthLike): TtsController {
  const synth = synthOverride ?? browserSynth();
  let rate: TtsRate = loadRate();
  let pauseSupported = synth ? typeof synth.pause === "function" && typeof synth.resume === "function" : false;
  const notifyState = () => ports.ui.speaking?.set(queue?.speaking ?? false, queue?.paused ?? false, pauseSupported, rate);
  const queue = synth
    ? new SpeechQueue(synth, (text, lang): UtteranceLike => {
        if (typeof SpeechSynthesisUtterance !== "undefined") {
          const u = new SpeechSynthesisUtterance(text);
          u.lang = lang;
          return u as unknown as UtteranceLike;
        }
        return { text, lang };
      }, () => notifyState(), () => rate)
    : null;

  const controller: TtsController = {
    get speaking() { return queue?.speaking ?? false; },
    get paused() { return queue?.paused ?? false; },
    get pauseSupported() { return pauseSupported; },
    get rate() { return rate; },
    toggle() {
      if (!queue) { ports.notify(MSG.unsupported); return; }
      if (queue.paused) { queue.resume(); notifyState(); return; }
      if (queue.speaking) { queue.stop(); return; }
      const sel = ports.map.selection();
      if (!sel) { ports.notify(MSG.noTopic); return; }
      const items = ports.map.topicText(sel.id);
      if (!items.length) { ports.notify(MSG.nothing); return; }
      queue.start(items);
      if (!queue.speaking) ports.notify(MSG.noVoice);
    },
    pauseToggle() {
      if (!queue || !queue.speaking) return;
      if (queue.paused) { queue.resume(); notifyState(); return; }
      if (!queue.pause()) pauseSupported = false;
      notifyState();
    },
    setRate(next: number) {
      rate = normalizeRate(next);
      saveRate(rate);
      notifyState();
    },
    stop() { queue?.stop(); },
    dispose() { queue?.stop(); },
  };

  ports.ui.palette.register({
    id: "tts.read",
    label: { vi: "Đọc Chủ đề", en: "Read topic aloud" },
    run: () => controller.toggle(),
  });
  return controller;
}
