// Áp Mẫu Bản đồ (ADR 0046): mint id node mới, kết quả là Bản đồ thường —
// không giữ cờ template, nâng cấp mẫu sau không đụng bản đồ đã tạo.
import type { MapState, Topic } from "../types.ts";
import type { TemplateBody, TemplateNodeInput } from "./templates";

export function buildMapStateFromTemplate(body: TemplateBody, lang: "vi" | "en"): MapState {
  const nodes: Topic[] = [];
  let nextId = 1;
  const walk = (n: TemplateNodeInput, parent: number, level: number) => {
    const id = nextId++;
    nodes.push({
      id,
      text: { [lang]: n.title[lang] ?? n.title.vi },
      def: n.note ? { [lang]: n.note[lang] ?? n.note.vi } : {},
      done: null,
      parent,
      level,
      icon: null,
      shape: null,
      x: 24 + (level - 1) * 220,
      y: 24 + (id - 1) * 48,
      collapsed: false,
    });
    for (const c of n.children ?? []) walk(c, id, level + 1);
  };
  walk(body.root, 0, 1);
  return { nodes, links: [], langs: [lang], title: {}, source: "", nextId };
}
