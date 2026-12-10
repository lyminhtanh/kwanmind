// Host ports for optional feature packages (PO-PM3, ADR 0027). A package
// imports only these interfaces (types); the host implements them and never
// imports package code beyond the dynamic loader in the registry. The port
// surface is deliberately minimal: no structural map writes, no cloud/file
// access, no network, no direct DOM or store access.

export interface FeatureSelection {
  id: number;
  text: string;
}

export type WriteDoneResult = { ok: true } | { ok: false; reason: "locked" | "missing" };

export interface FeatureChip {
  topicId: number;
  label: { vi: string; en: string };
}

export interface FeaturePaletteCommand {
  featureId: string;
  id: string;
  label: { vi: string; en: string };
}

export interface FeaturePorts {
  map: {
    /** Read the currently selected topic at call time (no live tracking). */
    selection(): FeatureSelection | null;
    /** Subtree text in preorder for read-aloud (ADR 0047); lang defaults to primary. */
    topicText(topicId: number, lang?: string): { id: number; lang: string; text: string }[];
    /** Set one topic's done flag through the host commit path (undoable,
     * refused while the editing lock is on, no-op when the topic is gone). */
    writeDone(topicId: number, done: boolean): WriteDoneResult;
    /** Read-only Việc list for due reminders (ADR 0045); [] when host lacks it. */
    tasks?: () => { id: number; due: string | null; done: boolean | null; text?: string }[];
  };
  clock: {
    now(): number;
    /** Register a repeating callback; returns the unsubscribe function. */
    every(ms: number, cb: () => void): () => void;
  };
  /** KV storage forced under the feature's own namespace prefix. */
  storage: {
    get(): unknown;
    set(value: unknown): void;
    clear(): void;
  };
  /** In-page toast; the host renders it (suppressed while Focus is on). */
  notify(message: { vi: string; en: string }): void;
  ui: {
    /** Register a palette command contributed by the package. */
    palette: {
      register(command: { id: string; label: { vi: string; en: string }; run: () => void }): void;
    };
    /** Set or clear the host-rendered status chip (never when disabled). */
    chip: {
      set(chip: FeatureChip | null): void;
    };
    /** Ask the host to open the package panel. */
    openPanel(): void;
    /** Report a read-aloud session starting/stopping so the host can label
     * its toggle (short text + aria-pressed); optional for other packages. */
    speaking?: { set(speaking: boolean, paused?: boolean, pauseSupported?: boolean, rate?: number): void };
  };
}

export interface FeatureModule {
  create(ports: FeaturePorts): FeatureHandle;
  /** React panel component; props are host-defined (the panel receives the
   * host's strings object). Kept opaque here so `src/lib` stays UI-free. */
  Panel: unknown;
}

export interface FeatureHandle {
  /** Run a manifest palette command by id. */
  runCommand(commandId: string): void;
  /** Cancel any running session state and stop timers (storage untouched). */
  dispose(): void;
}
