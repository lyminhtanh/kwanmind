import type { FeaturePorts } from "../../lib/features/ports";
import { SpeechQueue, type SynthLike, type UtteranceLike } from "./engine.ts";

export interface TtsController {
  toggle(): void;
  stop(): void;
  get speaking(): boolean;
  dispose(): void;
}

const MSG = {
  noVoice: { vi: "Không có giọng đọc phù hợp cho ngôn ngữ này.", en: "No matching voice for this language." },
  unsupported: { vi: "Trình duyệt không hỗ trợ đọc thành tiếng.", en: "This browser does not support read-aloud." },
  nothing: { vi: "Chủ đề này chưa có chữ để đọc.", en: "This topic has no text to read yet." },
  noTopic: { vi: "Hãy chọn một Chủ đề trước khi đọc to.", en: "Select a topic before reading aloud." },
} as const;

function browserSynth(): SynthLike | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const s = window.speechSynthesis;
  return {
    speak: (u) => s.speak(u as SpeechSynthesisUtterance),
    cancel: () => s.cancel(),
    getVoices: () => s.getVoices().map((v) => ({ lang: v.lang, default: v.default, name: v.name })),
  };
}

export function createTtsController(ports: FeaturePorts, synthOverride?: SynthLike): TtsController {
  const synth = synthOverride ?? browserSynth();
  const queue = synth
    ? new SpeechQueue(synth, (text, lang): UtteranceLike => {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang;
        return u as unknown as UtteranceLike;
      }, (speaking) => ports.ui.speaking?.set(speaking))
    : null;

  const controller: TtsController = {
    get speaking() { return queue?.speaking ?? false; },
    toggle() {
      if (!queue) { ports.notify(MSG.unsupported); return; }
      if (queue.speaking) { queue.stop(); return; }
      const sel = ports.map.selection();
      if (!sel) { ports.notify(MSG.noTopic); return; }
      const items = ports.map.topicText(sel.id);
      if (!items.length) { ports.notify(MSG.nothing); return; }
      queue.start(items);
      if (!queue.speaking) ports.notify(MSG.noVoice);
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
