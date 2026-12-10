// Mẫu Bản đồ khởi đầu (ADR 0046): index nhúng sẵn (id/tên/nodeCount) để gallery
// hiện ngay offline; thân từng mẫu ở bodies/<id>.ts, chỉ tải bằng dynamic import()
// khi người học chọn — đúng pattern registry của Pomodoro (ADR 0027/0040).

export interface TemplateNodeInput {
  title: { vi: string; en: string };
  note?: { vi: string; en: string };
  children?: TemplateNodeInput[];
}
export interface TemplateBody { version: number; root: TemplateNodeInput }
export interface TemplateIndexEntry {
  id: string;
  name: { vi: string; en: string };
  nodeCount: number;
}

export const TEMPLATE_INDEX: TemplateIndexEntry[] = [
  { id: "blank-hint", name: { vi: "Trống có gợi ý", en: "Brainstorm starter" }, nodeCount: 7 },
  { id: "weekly-plan", name: { vi: "Kế hoạch tuần", en: "Weekly plan" }, nodeCount: 18 },
  { id: "checklist", name: { vi: "Danh sách việc", en: "Checklist" }, nodeCount: 10 },
  { id: "project", name: { vi: "Dự án", en: "Project" }, nodeCount: 14 },
  { id: "learn-topic", name: { vi: "Học một chủ đề", en: "Learn a topic" }, nodeCount: 12 },
  { id: "event", name: { vi: "Sự kiện", en: "Event" }, nodeCount: 12 },
  { id: "decision", name: { vi: "So sánh / Quyết định", en: "Compare / decide" }, nodeCount: 10 },
  { id: "blank", name: { vi: "Trống thuần", en: "Blank" }, nodeCount: 1 },
];

export function templateIndexEntry(id: string): TemplateIndexEntry | null {
  return TEMPLATE_INDEX.find((t) => t.id === id) ?? null;
}

/** Tải thân mẫu khi chọn (không bao giờ ở bundle đầu). */
export async function loadTemplateBody(id: string): Promise<TemplateBody> {
  switch (id) {
    case "blank-hint": return (await import(/* webpackChunkName: "template-blank-hint" */ "./bodies/blank-hint.ts")).default;
    case "weekly-plan": return (await import(/* webpackChunkName: "template-weekly-plan" */ "./bodies/weekly-plan.ts")).default;
    case "checklist": return (await import(/* webpackChunkName: "template-checklist" */ "./bodies/checklist.ts")).default;
    case "project": return (await import(/* webpackChunkName: "template-project" */ "./bodies/project.ts")).default;
    case "learn-topic": return (await import(/* webpackChunkName: "template-learn-topic" */ "./bodies/learn-topic.ts")).default;
    case "event": return (await import(/* webpackChunkName: "template-event" */ "./bodies/event.ts")).default;
    case "decision": return (await import(/* webpackChunkName: "template-decision" */ "./bodies/decision.ts")).default;
    case "blank": return (await import(/* webpackChunkName: "template-blank" */ "./bodies/blank.ts")).default;
    default: throw new Error(`Unknown map template: ${id}`);
  }
}

export function countTemplateNodes(node: TemplateNodeInput): number {
  return 1 + (node.children ?? []).reduce((s, c) => s + countTemplateNodes(c), 0);
}

export interface PreviewLine { text: string; depth: number }

/** Flatten a template body depth-first for a read-only preview capped at
 *  `cap` lines; `total` stays the full node count so callers can say "+N more". */
export function flattenTemplatePreview(
  root: TemplateNodeInput,
  lang: string,
  cap = 20,
): { lines: PreviewLine[]; total: number } {
  const lines: PreviewLine[] = [];
  const walk = (n: TemplateNodeInput, depth: number) => {
    if (lines.length < cap) {
      const t = n.title as Record<string, string>;
      lines.push({ text: t[lang] || t.vi || t.en || "", depth });
    }
    for (const c of n.children ?? []) walk(c, depth + 1);
  };
  walk(root, 0);
  return { lines, total: countTemplateNodes(root) };
}