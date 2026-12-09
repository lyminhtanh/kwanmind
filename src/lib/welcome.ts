// First-open welcome line state (ADR 0049): device-local, never synced,
// never written into a File bản đồ. Pure helpers; the studio wires storage.
export const WELCOME_KEY = "kwanmind.welcome.v1";

export type WelcomeSeen = "dismissed" | "acted";
export interface WelcomeState {
  seen: WelcomeSeen;
  at: string;
}

export function parseWelcomeState(raw: string | null): WelcomeState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<WelcomeState>;
    if (parsed.seen !== "dismissed" && parsed.seen !== "acted") return null;
    return { seen: parsed.seen, at: typeof parsed.at === "string" ? parsed.at : "" };
  } catch {
    return null;
  }
}

export function welcomeIsSeen(raw: string | null): boolean {
  return parseWelcomeState(raw) !== null;
}

export function serializeWelcomeState(seen: WelcomeSeen, at: string): string {
  return JSON.stringify({ seen, at } satisfies WelcomeState);
}
