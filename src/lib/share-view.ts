// Lazy package `share-view` (ADR 0043, PO "Cùng xem" #1): builds ONE
// self-contained read-only HTML page from a frozen map snapshot. No app,
// no network, no script: the file renders anywhere a browser opens it.
// Payload is the ADR 0037 share payload (text only, never progress/keys).
// Loaded only via dynamic import() when the user chooses export (ADR 0027).
import type { LangMap, MapState } from "./mindmap.ts";
import { buildSharePayload } from "./share-link.ts";

export interface StandaloneShareOptions {
  lang?: string;
  title?: string;
}

function esc(s: string): string {
  return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
function pick(map: LangMap, lang: string | undefined): string {
  if (lang && map[lang]) return map[lang];
  const first = Object.values(map).find(Boolean);
  return first ?? "";
}

export function buildStandaloneShareHtml(state: MapState, opts: StandaloneShareOptions = {}): string {
  const payload = buildSharePayload(state);
  const lang = opts.lang && payload.langs.includes(opts.lang) ? opts.lang : payload.langs[0];
  const title = opts.title || pick(payload.title, lang) || "Kwanmind";
  const byId = new Map(payload.nodes.map((n) => [n.id, n]));
  const children = new Map<number, typeof payload.nodes>();
  for (const n of payload.nodes) {
    const parent = n.parent !== 0 && byId.has(n.parent) ? n.parent : 0;
    const arr = children.get(parent) ?? [];
    arr.push(n);
    children.set(parent, arr);
  }
  const renderList = (parent: number, depth: number): string => {
    const kids = children.get(parent) ?? [];
    if (!kids.length) return "";
    const items = kids.map((n) => {
      const def = n.d ? pick(n.d, lang) : "";
      const childHtml = renderList(n.id, depth + 1);
      return `<li><span class="t">${esc(pick(n.t, lang))}</span>${def ? `<span class="d">${esc(def)}</span>` : ""}${childHtml}</li>`;
    }).join("");
    return `<ul class="l${Math.min(depth, 3)}">${items}</ul>`;
  };
  const cross = payload.links.filter((l) => byId.has(l.from) && byId.has(l.to));
  const crossHtml = cross.length
    ? `<h2>${esc(lang === "vi" ? "Liên kết chéo" : "Cross-links")}</h2><ul>${cross.map((l) => `<li>${esc(pick(byId.get(l.from)!.t, lang))} → ${esc(pick(byId.get(l.to)!.t, lang))}</li>`).join("")}</ul>`
    : "";
  const note = lang === "vi"
    ? "Trang chỉ xem tự chứa: mở trực tiếp, không cần Kwanmind, không sửa được. Ai nhận file này đều đọc được toàn bộ chữ trong Bản đồ."
    : "Self-contained read-only page: opens directly, needs no Kwanmind, cannot be edited. Anyone who receives this file can read all text in the map.";
  return `<!doctype html>
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
body{font-family:system-ui,sans-serif;margin:2rem auto;max-width:56rem;padding:0 1rem;line-height:1.5;color:#1a1a1a}
h1{font-size:1.5rem}.note{color:#555;border:1px solid #ccc;border-radius:8px;padding:.6rem .9rem}
ul{margin:.2rem 0 .2rem 1.2rem;padding:0}.t{font-weight:600}.d{display:block;color:#444;font-weight:400}
.l1>li{margin-top:.6rem}
</style>
</head>
<body>
<h1>${esc(title)}</h1>
<p class="note">${esc(note)}</p>
<main>${renderList(0, 1)}</main>
${crossHtml}
</body>
</html>
`;
}
