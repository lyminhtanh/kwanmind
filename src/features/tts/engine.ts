// Pure read-aloud queue logic (ADR 0047). The synth is injected so unit
// tests drive a fake; the browser adapter lives in controller.ts.

export interface SpeechVoiceLike { lang: string; default?: boolean; name?: string }
export interface UtteranceLike { text: string; lang: string; voice?: SpeechVoiceLike; rate?: number; onend?: (() => void) | null; onerror?: (() => void) | null }
export interface SynthLike {
  speak(u: UtteranceLike): void;
  cancel(): void;
  getVoices(): SpeechVoiceLike[];
  pause?(): void;
  resume?(): void;
  paused?: boolean;
}
export const TTS_RATES = [0.75, 1, 1.25, 1.5] as const;
export type TtsRate = (typeof TTS_RATES)[number];
export function normalizeRate(v: unknown): TtsRate {
  return (TTS_RATES as readonly number[]).includes(v as number) ? (v as TtsRate) : 1;
}
export interface ReadItem { id: number; lang: string; text: string }

/** Exact lang → prefix (ja-JP→ja) → browser default voice; else null (no wrong-language fallback). */
export function pickVoice(voices: SpeechVoiceLike[], lang: string): SpeechVoiceLike | null {
  const wanted = lang.trim().toLowerCase();
  if (!wanted) return null;
  const exact = voices.find((v) => v.lang.toLowerCase() === wanted);
  if (exact) return exact;
  const prefix = voices.find((v) => v.lang.toLowerCase().split("-")[0] === wanted.split("-")[0]);
  if (prefix) return prefix;
  return voices.find((v) => v.default) ?? null;
}

export class SpeechQueue {
  private items: ReadItem[] = [];
  private index = 0;
  private generation = 0;
  speaking = false;
  paused = false;
  skipped = 0;

  private synth: SynthLike;
  private makeUtterance: (text: string, lang: string) => UtteranceLike;
  private onSpeakingChange?: (speaking: boolean, paused: boolean) => void;
  private getRate?: () => number;
  constructor(synth: SynthLike, makeUtterance: (text: string, lang: string) => UtteranceLike, onSpeakingChange?: (speaking: boolean, paused: boolean) => void, getRate?: () => number) {
    this.synth = synth;
    this.makeUtterance = makeUtterance;
    this.onSpeakingChange = onSpeakingChange;
    this.getRate = getRate;
  }
  private setSpeaking(v: boolean): void {
    if (this.speaking === v && !v) return;
    this.speaking = v;
    this.onSpeakingChange?.(v, this.paused);
  }
  private notifyState(): void { this.onSpeakingChange?.(this.speaking, this.paused); }
  get pauseSupported(): boolean { return typeof this.synth.pause === "function" && typeof this.synth.resume === "function"; }
  pause(): boolean {
    if (!this.speaking || this.paused || !this.pauseSupported) return false;
    try { this.synth.pause!(); } catch { return false; }
    if (this.synth.paused !== true) return false;
    this.paused = true; this.notifyState(); return true;
  }
  resume(): boolean {
    if (!this.speaking || !this.paused || !this.pauseSupported) return false;
    try { this.synth.resume!(); } catch { return false; }
    this.paused = false; this.notifyState(); return true;
  }

  start(items: ReadItem[]): void {
    this.stop();
    this.items = items;
    this.index = 0;
    this.skipped = 0;
    this.paused = false;
    this.setSpeaking(items.length > 0);
    this.next();
  }

  stop(): void {
    this.generation += 1;
    this.items = [];
    this.index = 0;
    this.paused = false;
    this.setSpeaking(false);
    try { this.synth.cancel(); } catch { /* best effort */ }
  }

  private next(): void {
    const gen = this.generation;
    while (this.index < this.items.length) {
      const item = this.items[this.index++];
      const voice = pickVoice(this.synth.getVoices(), item.lang);
      if (!voice) { this.skipped += 1; continue; }
      const u = this.makeUtterance(item.text, item.lang);
      u.rate = this.getRate ? normalizeRate(this.getRate()) : 1;
      u.voice = voice;
      u.onend = () => { if (gen === this.generation) this.next(); };
      u.onerror = () => { if (gen === this.generation) this.next(); };
      this.synth.speak(u);
      return;
    }
    this.setSpeaking(false);
    this.items = [];
  }

  get activeCount(): number { return this.items.length - this.index + (this.speaking ? 1 : 0); }
}
