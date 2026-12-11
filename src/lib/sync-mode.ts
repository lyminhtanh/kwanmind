// ADR 0050: sync-mode detection (pure rules).
// Intermediary static hosts get folder mode by default; a registered OAuth
// origin (incl. kwanmind.vercel.app overlap) gets OAuth; other/custom hosts
// get OAuth only when the origin is registered AND a client ID is configured.
// Per-device manual override always wins (stored outside the File bản đồ).
import { isDriveOriginSupported } from "./drive/auth.ts";

export type SyncMode = "folder" | "oauth";
export const FOLDER_SYNC_DEBOUNCE_MS = 2000;
export const SYNC_MODE_OVERRIDE_KEY = "kwanmind.syncModeOverride";

export function isIntermediaryHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return h.endsWith(".pages.dev") || h.endsWith(".vercel.app") || h.endsWith(".github.io");
}

export interface DetectSyncModeOptions {
  driveOriginSupported?: boolean;
  driveConfigured?: boolean;
  /** Custom-domain origin registered in the OAuth client (owner action). */
  originRegistered?: boolean;
}

export function detectSyncMode(hostname: string, opts: DetectSyncModeOptions = {}): SyncMode {
  const registered =
    opts.driveOriginSupported ?? isDriveOriginSupported(hostname);
  const configured = opts.driveConfigured ?? true;
  // Registered OAuth origin wins over the intermediary suffix rule
  // (kwanmind.vercel.app overlap + localhost dev, ADR 0050 §1) even before
  // a client ID is configured for this build.
  if (registered) return "oauth";
  if (isIntermediaryHost(hostname)) return "folder";
  if (opts.originRegistered && configured) return "oauth";
  return "folder";
}

export function resolveSyncMode(detected: SyncMode, override: SyncMode | null): SyncMode {
  return override ?? detected;
}

export function parseSyncModeOverride(raw: string | null): SyncMode | null {
  return raw === "folder" || raw === "oauth" ? raw : null;
}

/** Pure debounce rule: due when >= delay elapsed since last edit. */
export function isSyncDebounceDue(lastEditAt: number, now: number, delayMs = FOLDER_SYNC_DEBOUNCE_MS): boolean {
  return now - lastEditAt >= delayMs;
}

export function readSyncModeOverride(): SyncMode | null {
  try {
    return parseSyncModeOverride(window.localStorage.getItem(SYNC_MODE_OVERRIDE_KEY));
  } catch {
    return null;
  }
}

export function writeSyncModeOverride(mode: SyncMode | null): void {
  try {
    if (mode) window.localStorage.setItem(SYNC_MODE_OVERRIDE_KEY, mode);
    else window.localStorage.removeItem(SYNC_MODE_OVERRIDE_KEY);
  } catch {
    // Preference only.
  }
}
