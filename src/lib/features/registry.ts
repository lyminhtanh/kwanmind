// Static in-repo feature registry (PO-PM2, ADR 0027): id → manifest with a
// dynamic `import()` loader. The host imports only this file and the port
// interfaces; package implementations load on first enable. Packages are
// off by default: no palette commands, no chip, no chunk request.

import type { FeatureModule } from "./ports";

export interface FeatureManifestCommand {
  id: string;
  label: { vi: string; en: string };
}

export interface FeatureManifest {
  id: string;
  version: string;
  apiVersion: string;
  name: { vi: string; en: string };
  loader: () => Promise<FeatureModule>;
  /** Gate evaluated before the loader runs (ADR 0044): absent = always on.
   * Publishing needs no network/credentials → `() => true`; pinning it false
   * is the rollback switch for the publish-web package. */
  enabledWhen?: () => boolean;
  paletteCommands: FeatureManifestCommand[];
  ports: string[];
  storageNamespace: string;
}

export const HOST_API_VERSION = "1";

export function readDueRemindersEnabled(): boolean {
  try { const r = JSON.parse(globalThis.localStorage?.getItem("kwanmind.duereminders.v1") ?? "null") as { enabled?: unknown } | null; return r?.enabled === true; } catch { return false; }
}

export const FEATURES: FeatureManifest[] = [
  {
    id: "pomodoro",
    version: "1.0.0",
    apiVersion: "1",
    name: { vi: "Hẹn giờ tập trung", en: "Focus timer" },
    loader: () =>
      import(
        /* webpackChunkName: "feature-pomodoro" */
        "../../features/pomodoro"
      ).then((m) => m.default),
    paletteCommands: [
      { id: "pomodoro.open", label: { vi: "Bắt đầu phiên Hẹn giờ tập trung", en: "Start a focus-timer session" } },
    ],
    ports: ["map.selection", "map.writeDone", "clock", "storage", "notify", "ui.palette", "ui.chip", "ui.openPanel"],
    storageNamespace: "kwanmind.pomodoro.v1",
  },
  {
    id: "tts",
    version: "1.0.0",
    apiVersion: "1",
    name: { vi: "Giọng đọc Chủ đề", en: "Topic read-aloud" },
    loader: () =>
      import(
        /* webpackChunkName: "feature-tts" */
        "../../features/tts"
      ).then((m) => m.default),
    paletteCommands: [
      { id: "tts.read", label: { vi: "Đọc Chủ đề", en: "Read topic aloud" } },
    ],
    ports: ["map.selection", "map.topicText", "storage", "notify", "ui.palette"],
    storageNamespace: "kwanmind.tts.v1",
  },
  {
    id: "due-reminders",
    version: "1.0.0",
    apiVersion: "1",
    name: { vi: "Nhắc hạn Việc", en: "Task due reminders" },
    loader: () =>
      import(
        /* webpackChunkName: "feature-due-reminders" */
        "../../features/due-reminders"
      ).then((m) => m.default),
    enabledWhen: readDueRemindersEnabled,
    paletteCommands: [
      { id: "due.open", label: { vi: "Nhắc hạn Việc", en: "Task due reminders" } },
    ],
    ports: ["map.selection", "map.writeDone", "map.tasks", "clock", "storage", "notify", "ui.palette", "ui.chip", "ui.openPanel"],
    storageNamespace: "kwanmind.duereminders.v1",  },
  {
    id: "publish-web",
    version: "1.0.0",
    apiVersion: "1",
    name: { vi: "Xuất bản trang web tĩnh", en: "Publish static web page" },
    loader: () =>
      import(
        /* webpackChunkName: "feature-publish-web" */
        "../../features/publish-web"
      ).then((m) => m.default),
    enabledWhen: () => true,
    paletteCommands: [
      { id: "publish.open", label: { vi: "Xuất bản trang web tĩnh", en: "Publish static web page" } },
    ],
    ports: ["ui.palette", "ui.openPanel"],
    storageNamespace: "kwanmind.publish-web.v1",
  },
];

export function getFeatureManifest(id: string): FeatureManifest | null {
  return FEATURES.find((f) => f.id === id) ?? null;
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Chunk path pattern the service worker exempts for an enabled package
 * (mirrors `path.includes("/feature-{id}-")` in public/sw.js). */
export function featureChunkPattern(id: string): RegExp {
  return new RegExp(`/feature-${escapeRegExp(id)}-`);
}

export interface VisibleFeatureCommand extends FeatureManifestCommand {
  featureId: string;
}

/** Palette commands are visible only for features both enabled and loaded. */
export function commandsForEnabledFeatures(
  enabledIds: ReadonlySet<string>,
  loadedIds: ReadonlySet<string>,
): VisibleFeatureCommand[] {
  const out: VisibleFeatureCommand[] = [];
  for (const manifest of FEATURES) {
    if (!enabledIds.has(manifest.id) || !loadedIds.has(manifest.id)) continue;
    for (const command of manifest.paletteCommands) out.push({ ...command, featureId: manifest.id });
  }
  return out;
}
