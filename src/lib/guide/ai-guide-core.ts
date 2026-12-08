// Pure validation for guide answers (PO-CF3): anything malformed, empty,
// overlong, or naming a passage that was never sent becomes null so the
// panel silently falls back to the bundled guide cards.

export const MAX_ANSWER_CHARS = 600;
export const MAX_PASSAGES = 3;

export type GuidePassageForModel = { id: string; title: string; text: string };

/** The passages sent with a question, cut to what the Worker accepts. */
export function passagesForModel(
  passages: readonly GuidePassageForModel[],
): GuidePassageForModel[] {
  return passages.slice(0, MAX_PASSAGES).map((passage) => ({
    id: passage.id,
    title: passage.title.slice(0, 120),
    text: passage.text.slice(0, 800),
  }));
}

/**
 * The answer and the passages it names, or null when anything is wrong:
 * not an object, no text, text too long, no passage named, or a named
 * passage that was never sent.
 */
export function validateGuideAnswer(
  raw: unknown,
  sentIds: readonly string[],
): { answer: string; used: string[] } | null {
  if (!raw || typeof raw !== "object") return null;
  const { answer, used } = raw as { answer?: unknown; used?: unknown };
  if (typeof answer !== "string" || !Array.isArray(used)) return null;
  const text = answer.replace(/[\u0000-\u001f\u007f]+/g, " ").trim();
  if (!text || text.length > MAX_ANSWER_CHARS) return null;
  if (!used.length || used.some((id) => typeof id !== "string" || !sentIds.includes(id))) return null;
  return { answer: text, used: [...new Set(used as string[])] };
}
