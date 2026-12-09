// Lazy package `feature-publish-web` (ADR 0044, PO "Xuất bản thành trang web
// tĩnh"): builds a FULL published page per Bản đồ — interactive (reveal,
// local check, speechSynthesis), images/audio embedded as data: URIs on
// opt-in — distinct from `share-view` (ADR 0043: minimal read-only snapshot,
// no script). Loaded only via dynamic import() when the user opens Publish;
// rollback = pin `enabledWhen` to false (ADR 0027). Never carries progress,
// sync/cloud state, or keys (ADR 0018/0037 precedent).
import type { LangMap, MapState } from "./mindmap.ts";
import { buildSharePayload } from "./share-link.ts";

export const PUBLISH_FORMAT_VERSION = 1;
/** Publish needs no network and no credentials, so it is always available. */
export const enabledWhen = (): boolean => true;
/** Audio is opt-in (default off); warn past this total per page (PO #6). */
export const PUBLISH_AUDIO_WARN_BYTES = 10 * 1024 * 1024;

export interface PublishOptions {
  lang?: string;
  title?: string;
  /** Stable id stamped in <meta> + manifest; derived from map when absent. */
  id?: string;
  /** topicId -> already-encoded `data:image/...` URI (embedded verbatim). */
  images?: Record<number, string>;
  /** topicId -> `data:audio/...` URI; embedded ONLY when includeAudio. */
  audio?: Record<number, string>;
  audioOpts?: { includeAudio?: boolean };
  /** Brand-token CSS variables rendered at export time (no hardcoded hex). */
  tokens?: Record<string, string>;
}

const esc = (s: string): string =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const pick = (map: LangMap, lang: string): string => map[lang] || Object.values(map).find(Boolean) || "";
const DATA_IMAGE = /^data:image\/[a-z0-9.+-]+;base64,/i;
const DATA_AUDIO = /^data:audio\/[a-z0-9.+-]+;base64,/i;

export function slugifyPublishName(title: string, fallback = "kwanmind"): string {
  const s = title.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[đĐ]/g, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return s || fallback;
}

export interface PublishedPage { html: string; fileName: string; title: string; id: string; warnings: string[] }

export function buildPublishedHtml(state: MapState, opts: PublishOptions = {}): PublishedPage {
  const payload = buildSharePayload(state);
  const lang = opts.lang && payload.langs.includes(opts.lang) ? opts.lang : payload.langs[0];
  const title = opts.title || pick(payload.title, lang) || "Kwanmind";
  const warnings: string[] = [];
  const id = opts.id || `map-${payload.nodes.length}n-${slugifyPublishName(title)}`;
  const byId = new Map(payload.nodes.map((n) => [n.id, n]));
  const children = new Map<number, typeof payload.nodes>();
  for (const n of payload.nodes) {
    const p = n.parent !== 0 && byId.has(n.parent) ? n.parent : 0;
    children.set(p, [...(children.get(p) ?? []), n]);
  }
  const img = (nid: number): string => {
    const v = opts.images?.[nid];
    return v && DATA_IMAGE.test(v) ? `<img class="ph" src="${v}" alt="">` : "";
  };
  const includeAudio = opts.audioOpts?.includeAudio === true;
  let audioBytes = 0;
  const aud = (nid: number): string => {
    if (!includeAudio) return "";
    const v = opts.audio?.[nid];
    if (!v || !DATA_AUDIO.test(v)) return "";
    audioBytes += v.length;
    return `<audio controls preload="none" src="${v}"></audio>`;
  };
  const render = (parent: number): string => (children.get(parent) ?? []).map((n) => {
    const def = n.d ? pick(n.d, lang) : "";
    const label = pick(n.t, lang);
    return `<li class="topic" data-topic="${n.id}"><span class="t">${esc(label)}</span>`
      + `<button type="button" class="speak" data-speak="${esc(label)}" aria-label="Listen">🔊</button>`
      + `<label class="check"><input type="checkbox"> ${esc(lang === "vi" ? "Đã thuộc" : "Got it")}</label>`
      + img(n.id) + aud(n.id)
      + (def ? `<details class="def"><summary>${esc(lang === "vi" ? "Hiện định nghĩa" : "Show definition")}</summary><p>${esc(def)}</p></details>` : "")
      + (children.has(n.id) ? `<ul>${render(n.id)}</ul>` : "") + `</li>`;
  }).join("");
  const cross = payload.links.filter((l) => byId.has(l.from) && byId.has(l.to));
  const crossHtml = cross.length
    ? `<h2>${esc(lang === "vi" ? "Liên kết chéo" : "Cross-links")}</h2><ul>${cross.map((l) => `<li>${esc(pick(byId.get(l.from)!.t, lang))} → ${esc(pick(byId.get(l.to)!.t, lang))}</li>`).join("")}</ul>` : "";
  if (audioBytes > PUBLISH_AUDIO_WARN_BYTES) warnings.push(`audio-size:${audioBytes}`);
  const tokens = Object.entries(opts.tokens ?? {})
    .filter(([k, v]) => /^--[a-z0-9-]+$/i.test(k) && !/[<>{}]/.test(v)).map(([k, v]) => `${k}:${v}`).join(";");
  const footer = lang === "vi"
    ? "Xuất từ Kwanmind · trang tĩnh tự chứa · ô kiểm tra chỉ có tác dụng trong phiên mở trang này, không lưu."
    : "Exported from Kwanmind · self-contained static snapshot · checks last only while this page is open.";
  const html = `<!doctype html>
<!-- kwanmind:publish-format v${PUBLISH_FORMAT_VERSION} -->
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="kwanmind:map-id" content="${esc(id)}">
<meta name="kwanmind:publish-format" content="${PUBLISH_FORMAT_VERSION}">
<title>${esc(title)}</title>
<style>
:root{${tokens}}
body{font-family:system-ui,sans-serif;margin:2rem auto;max-width:56rem;padding:0 1rem;line-height:1.55;color:var(--ink,#1a1a1a);background:var(--paper,#fff)}
h1{font-size:1.6rem}.t{font-weight:600}.d,.def p{color:var(--muted,#444)}
ul{margin:.25rem 0 .25rem 1.2rem;padding:0}.topic{margin-top:.5rem}
.ph{max-width:min(1200px,100%);height:auto;display:block;margin:.4rem 0;border-radius:8px}
audio{display:block;margin:.4rem 0}.speak{background:none;border:0;cursor:pointer;font-size:1rem}
.check{margin-left:.6rem;font-size:.9rem}footer{margin-top:2rem;font-size:.85rem;color:var(--muted,#555);border-top:1px solid currentColor;padding-top:.6rem}
</style>
</head>
<body>
<h1>${esc(title)}</h1>
<main><ul>${render(0)}</ul></main>
${crossHtml}
<footer>${esc(footer)}</footer>
<script>
// In-page checks are session-only (PO #2/#11): no localStorage app state.
document.querySelectorAll("[data-speak]").forEach(function(b){
  b.addEventListener("click",function(){
    if(!("speechSynthesis" in window)) return;
    var u=new SpeechSynthesisUtterance(b.getAttribute("data-speak"));
    u.lang=document.documentElement.lang||""; speechSynthesis.cancel(); speechSynthesis.speak(u);
  });
});
</script>
</body>
</html>
`;
  return { html, fileName: `${slugifyPublishName(title)}-${id.slice(-8)}.html`, title, id, warnings };
}

export interface PublishBatchEntry { id: string; title: string; fileName: string }
export interface PublishBatch { files: { name: string; content: string }[]; manifest: { version: number; exportedAt: string; pages: PublishBatchEntry[] } }

export function buildPublishBatch(pages: PublishedPage[], exportedAt = new Date().toISOString()): PublishBatch {
  const manifest = { version: PUBLISH_FORMAT_VERSION, exportedAt, pages: pages.map((p) => ({ id: p.id, title: p.title, fileName: p.fileName })) };
  const index = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Kwanmind — Đã xuất bản</title></head><body><h1>Kwanmind</h1><ul>`
    + pages.map((p) => `<li><a href="${esc(p.fileName)}">${esc(p.title)}</a></li>`).join("") + `</ul></body></html>\n`;
  return {
    files: [{ name: "index.html", content: index }, ...pages.map((p) => ({ name: p.fileName, content: p.html })), { name: "manifest.json", content: JSON.stringify(manifest, null, 2) + "\n" }],
    manifest,
  };
}

// Minimal STORE-method ZIP (no compression): batch exports are HTML text an
// external host serves as-is; CRC32 table inline keeps the lazy chunk lean.
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
export function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of data) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function buildZip(files: { name: string; content: string }[]): Uint8Array {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = []; const central: Uint8Array[] = []; let offset = 0;
  const u16 = (v: number) => new Uint8Array([v & 0xff, (v >>> 8) & 0xff]);
  const u32 = (v: number) => new Uint8Array([v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff]);
  const cat = (...parts: Uint8Array[]) => { const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };
  for (const f of files) {
    const name = enc.encode(f.name); const data = enc.encode(f.content); const crc = crc32(data);
    const local = cat(u32(0x04034b50), u16(20), u16(0x800), u16(0), u16(0), u16(0), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), name);
    chunks.push(local, data);
    central.push(cat(u32(0x02014b50), u16(20), u16(20), u16(0x800), u16(0), u16(0), u16(0), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset), name));
    offset += local.length + data.length;
  }
  const cd = cat(...central);
  const end = cat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(cd.length), u32(offset), u16(0));
  return cat(...chunks, cd, end);
}
