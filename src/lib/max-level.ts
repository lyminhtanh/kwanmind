/** Chi tiết tối đa (shown depth) default, per GLOSSARY: Gọn=1, Chi tiết=2,
 * Đầy đủ=3. A fresh user (nothing stored) opens at Đầy đủ so no Chủ đề is
 * hidden by the cap unseen; an explicitly stored choice is kept as-is. */
export const FULL_MAX_LEVEL = 3;
export const MIN_MAX_LEVEL = 1;
export const MAX_LEVEL_STORAGE_KEY = "kwanmind.maxLevel.v1";

/** Stored choice if it is a valid level (1-3), else null (nothing saved). */
export function parseStoredMaxLevel(raw: string | null): number | null {
  if (raw === null) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= MIN_MAX_LEVEL && n <= FULL_MAX_LEVEL ? n : null;
}

/** Initial shown depth: the user's stored choice when present, else Full. */
export function initialMaxLevel(storedRaw: string | null): number {
  return parseStoredMaxLevel(storedRaw) ?? FULL_MAX_LEVEL;
}

/** Clean mode (Chế độ gọn, ADR 0145): Easy Read off. The view cap is pinned
 * to Đầy đủ — the stored choice is kept for Easy Read, never overwritten. */
export function isCleanMode(easyRead: boolean): boolean { return !easyRead; }
export function effectiveMaxLevel(storedLevel: number, opts: { clean: boolean }): number {
  return opts.clean ? FULL_MAX_LEVEL : storedLevel;
}
