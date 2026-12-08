// Real services for the guide setup card (PO-CF2): the assistant key and
// Worker URL live only in this device's localStorage; health retries mirror
// the reference app (~2 minutes for a brand-new Worker).

import { GUIDE_AI_KEY, normalizeWorkerUrl } from "./ai-guide.ts";
import type { SetupHealth } from "./setup-machine.ts";

const RETRY = { attempts: 24, delayMs: 5000, timeoutMs: 8000 };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** 32 random bytes as URL-safe text. The browser makes it, so it never travels anywhere. */
export function makeAppKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

interface RawConfig {
  url?: unknown;
  key?: unknown;
}

function readRawConfig(): { url: string; key: string } {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(GUIDE_AI_KEY) ?? "null") as RawConfig | null;
    return {
      url: typeof parsed?.url === "string" ? parsed.url : "",
      key: typeof parsed?.key === "string" ? parsed.key : "",
    };
  } catch {
    return { url: "", key: "" };
  }
}

function writeRawConfig(cfg: { url: string; key: string }): void {
  try {
    window.localStorage.setItem(GUIDE_AI_KEY, JSON.stringify(cfg));
  } catch {
    // Storage unavailable: the flow still runs for this visit where possible.
  }
}

export function readAssistantKey(): string {
  return readRawConfig().key;
}

export function removeGuideAiConfig(): void {
  try {
    window.localStorage.removeItem(GUIDE_AI_KEY);
  } catch {
    // Nothing to remove.
  }
}

async function readHealth(base: string, key: string, timeoutMs: number): Promise<SetupHealth | "retry"> {
  let response: Response;
  try {
    response = await fetch(`${base}/health`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    return "retry";
  }
  if (response.status === 401) return { features: [], problem: "key" };
  if (response.status === 403) return { features: [], problem: "origin" };
  if (!response.ok) return "retry";
  try {
    const body = (await response.json()) as { features?: unknown };
    const features = Array.isArray(body.features)
      ? body.features.filter((item): item is string => typeof item === "string")
      : [];
    return { features };
  } catch {
    return "retry";
  }
}

export const browserSetupServices = {
  async ensureKey(): Promise<void> {
    const cfg = readRawConfig();
    if (!cfg.key) writeRawConfig({ url: cfg.url, key: makeAppKey() });
  },
  async health(url: string): Promise<SetupHealth | null> {
    const base = normalizeWorkerUrl(url);
    const key = readRawConfig().key;
    if (!base || !key) return null;
    for (let attempt = 0; attempt < RETRY.attempts; attempt++) {
      if (typeof navigator !== "undefined" && navigator.onLine === false) return null;
      const result = await readHealth(base, key, RETRY.timeoutMs);
      if (result !== "retry") return result;
      if (attempt < RETRY.attempts - 1) await sleep(RETRY.delayMs);
    }
    return null;
  },
  async saveWorker(url: string): Promise<void> {
    const cfg = readRawConfig();
    writeRawConfig({ url: normalizeWorkerUrl(url) ?? url, key: cfg.key });
  },
};
