// Client for the person's own guide Worker (PO-CF3): asks only when a
// Worker URL + assistant key are configured on this device, with a 20s
// timeout and a single attempt. Every failure returns null silently so the
// panel falls back to the bundled guide passages. The payload is exactly
// {question, passages, lang} — never any Bản đồ content.

import {
  passagesForModel,
  validateGuideAnswer,
  type GuidePassageForModel,
} from "./ai-guide-core.ts";

export const GUIDE_AI_KEY = "kwanmind.guideai.v1";
const TIMEOUT_MS = 20_000;

export interface GuideAiConfig {
  url: string;
  key: string;
}

/** Normalize a pasted Worker URL: https (or localhost), no trailing slash/path. */
export function normalizeWorkerUrl(raw: string): string | null {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:" && u.hostname !== "localhost") return null;
    return u.origin;
  } catch {
    return null;
  }
}

export function readGuideAiConfig(): GuideAiConfig | null {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(GUIDE_AI_KEY) ?? "null") as {
      url?: unknown;
      key?: unknown;
    } | null;
    if (!parsed || typeof parsed.key !== "string" || !parsed.key || typeof parsed.url !== "string") return null;
    const url = normalizeWorkerUrl(parsed.url);
    return url ? { url, key: parsed.key } : null;
  } catch {
    return null;
  }
}

export function hasGuideAiConfig(): boolean {
  return readGuideAiConfig() !== null;
}

export async function askGuideModel(
  question: string,
  passages: readonly GuidePassageForModel[],
  lang: "vi" | "en",
  config: GuideAiConfig | null = readGuideAiConfig(),
  timeoutMs = TIMEOUT_MS,
): Promise<{ answer: string; used: string[] } | null> {
  if (!config || !passages.length || (typeof navigator !== "undefined" && navigator.onLine === false)) return null;
  const sent = passagesForModel(passages);
  try {
    const response = await fetch(`${config.url}/ai/guide`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.key}` },
      body: JSON.stringify({ question: question.slice(0, 300), passages: sent, lang }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) return null;
    return validateGuideAnswer(await response.json(), sent.map((p) => p.id));
  } catch {
    return null;
  }
}
