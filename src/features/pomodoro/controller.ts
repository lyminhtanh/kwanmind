// Pomodoro controller: owns engine state, storage, the 1s host tick, beep /
// vibrate, notifications and the host chip. Talks to the host only through
// the port interfaces (PO-PM3) — no DOM, no store, no network.

import type { FeaturePorts } from "../../lib/features/ports";
import {
  adjustBreakMin,
  adjustWorkMin,
  formatClock,
  initialTimer,
  pause as pauseTimer,
  progress,
  remainingMs,
  resetTimer,
  resume as resumeTimer,
  startWork,
  tick as tickEngine,
  type PomodoroSettings,
  type PomodoroTimer,
} from "./engine.ts";
import { appendSession, countSessionsFor, defaultStored, lastSessionFor, parseStoredPomodoro, totalMinutesFor, type PomodoroStored } from "./storage.ts";

export interface PomodoroSnapshot {
  settings: PomodoroSettings;
  sessions: PomodoroStored["sessions"];
  timer: PomodoroTimer;
  remainingMs: number;
  progress: number;
  /** Completed sessions on the topic this timer is (or was) attached to. */
  topicSessionCount: number;
  /** Most recent completed session on that topic, or null when none yet. */
  topicLastSession: PomodoroStored["sessions"][number] | null;
  /** Total work minutes across that topic's completed sessions. */
  topicTotalMinutes: number;
}

export interface PomodoroController {
  getSnapshot(): PomodoroSnapshot;
  subscribe(listener: () => void): () => void;
  start(): void;
  pause(): void;
  resume(): void;
  reset(): void;
  adjustWork(delta: number): void;
  adjustBreak(delta: number): void;
  setSound(enabled: boolean): void;
  setVibrate(enabled: boolean): void;
  /** Explicit user press: mark the pending topic done via the host port. */
  markDone(): void;
  clearData(): void;
  dispose(): void;
}

const MSG = {
  workDone: { vi: "Hết giờ làm — nghỉ một chút. Đánh dấu xong trong panel khi sẵn sàng.", en: "Work time is up — take a break. Mark done in the panel when ready." },
  breakDone: { vi: "Hết giờ nghỉ.", en: "Break is over." },
  markedDone: { vi: "Đã ghi đã xong cho Chủ đề.", en: "Marked the topic done." },
  locked: { vi: "Đang khóa — bấm nút ổ khóa để mở khóa mà sửa", en: "Locked — press the lock button to unlock and edit" },
  topicGone: { vi: "Chủ đề không còn trên Bản đồ.", en: "That topic is no longer on the map." },
  pickTopicFirst: { vi: "Chọn một Chủ đề trước", en: "Choose a topic first" },
} as const;

export function createPomodoroController(ports: FeaturePorts): PomodoroController {
  let stored: PomodoroStored = parseStoredPomodoro(ports.storage.get());
  let timer: PomodoroTimer = initialTimer();
  let snapshot: PomodoroSnapshot | null = null;
  let disposed = false;
  let audioCtx: AudioContext | null = null;
  const listeners = new Set<() => void>();

  const persist = () => ports.storage.set(stored);

  const buildSnapshot = (): PomodoroSnapshot => {
    const now = ports.clock.now();
    return {
      settings: stored.settings,
      sessions: stored.sessions,
      timer,
      remainingMs: remainingMs(timer, now),
      progress: progress(timer, stored.settings, now),
      topicSessionCount: countSessionsFor(stored.sessions, timer.topicId ?? timer.pendingDoneTopicId),
      topicLastSession: lastSessionFor(stored.sessions, timer.topicId ?? timer.pendingDoneTopicId),
      topicTotalMinutes: totalMinutesFor(stored.sessions, timer.topicId ?? timer.pendingDoneTopicId),
    };
  };

  const emit = () => {
    snapshot = buildSnapshot();
    updateChip(snapshot);
    for (const listener of [...listeners]) listener();
  };

  const updateChip = (snap: PomodoroSnapshot) => {
    if (snap.timer.phase === "idle" || snap.timer.topicId === null) {
      ports.ui.chip.set(null);
      return;
    }
    const clock = formatClock(snap.remainingMs);
    const phaseWord = snap.timer.phase === "work" ? { vi: "Làm", en: "Work" } : { vi: "Nghỉ", en: "Break" };
    ports.ui.chip.set({
      topicId: snap.timer.topicId,
      label: { vi: `${phaseWord.vi} ${clock}`, en: `${phaseWord.en} ${clock}` },
    });
  };

  const beep = () => {
    if (!stored.settings.sound || !audioCtx) return;
    try {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.18, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.45);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.5);
    } catch {
      // Audio is best-effort; the visual state still advances.
    }
  };

  const ensureAudioFromGesture = () => {
    if (!stored.settings.sound) return;
    try {
      audioCtx ??= new AudioContext();
      void audioCtx.resume().catch(() => undefined);
    } catch {
      audioCtx = null;
    }
  };

  const advance = () => {
    if (disposed) return;
    const result = tickEngine(timer, stored.settings, ports.clock.now());
    const crossed = result.timer !== timer || result.completed.length > 0;
    timer = result.timer;
    if (!crossed && (timer.phase === "idle" || timer.paused)) return;
    if (result.completed.length) {
      for (const session of result.completed) stored = { ...stored, sessions: appendSession(stored.sessions, session) };
      persist();
      if (stored.settings.vibrate) {
        try {
          navigator.vibrate?.(200);
        } catch {
          // Vibration is best-effort.
        }
      }
      beep();
      ports.notify(MSG.workDone);
    }
    if (result.finishedBreak && !result.finishedWork) ports.notify(MSG.breakDone);
    emit();
  };

  const stopTick = ports.clock.every(1000, advance);

  const controller: PomodoroController = {
    getSnapshot() {
      snapshot ??= buildSnapshot();
      return snapshot;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    start() {
      if (timer.phase !== "idle") return;
      const selection = ports.map.selection();
      if (!selection) {
        ports.notify(MSG.pickTopicFirst);
        return;
      }
      ensureAudioFromGesture();
      timer = startWork(timer, stored.settings, ports.clock.now(), selection);
      emit();
    },
    pause() {
      const next = pauseTimer(timer, ports.clock.now());
      if (next === timer) return;
      timer = next;
      emit();
    },
    resume() {
      const next = resumeTimer(timer, ports.clock.now());
      if (next === timer) return;
      ensureAudioFromGesture();
      timer = next;
      emit();
    },
    reset() {
      timer = resetTimer();
      emit();
    },
    adjustWork(delta) {
      const next = adjustWorkMin(stored.settings, timer, delta);
      if (next === stored.settings) return;
      stored = { ...stored, settings: next };
      persist();
      emit();
    },
    adjustBreak(delta) {
      const next = adjustBreakMin(stored.settings, timer, delta);
      if (next === stored.settings) return;
      stored = { ...stored, settings: next };
      persist();
      emit();
    },
    setSound(enabled) {
      stored = { ...stored, settings: { ...stored.settings, sound: enabled } };
      persist();
      emit();
    },
    setVibrate(enabled) {
      stored = { ...stored, settings: { ...stored.settings, vibrate: enabled } };
      persist();
      emit();
    },
    markDone() {
      const topicId = timer.pendingDoneTopicId ?? timer.topicId;
      if (topicId === null) return;
      const result = ports.map.writeDone(topicId, true);
      if (!result.ok) {
        ports.notify(result.reason === "locked" ? MSG.locked : MSG.topicGone);
        if (result.reason === "missing") {
          timer = { ...timer, pendingDoneTopicId: null };
          emit();
        }
        return;
      }
      timer = { ...timer, pendingDoneTopicId: null };
      ports.notify(MSG.markedDone);
      emit();
    },
    clearData() {
      stored = defaultStored();
      timer = resetTimer();
      ports.storage.clear();
      emit();
    },
    dispose() {
      disposed = true;
      stopTick();
      listeners.clear();
      ports.ui.chip.set(null);
      if (audioCtx) {
        void audioCtx.close().catch(() => undefined);
        audioCtx = null;
      }
    },
  };

  // Register the palette command through the port; the host renders the
  // manifest command as well, and both paths open this panel.
  ports.ui.palette.register({
    id: "pomodoro.open",
    label: { vi: "Bắt đầu phiên Hẹn giờ tập trung", en: "Start a focus-timer session" },
    run: () => ports.ui.openPanel(),
  });
  ports.ui.chip.set(null);
  emit();
  return controller;
}
