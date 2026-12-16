import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { test } from "node:test";
import {sampleState} from "./sample.ts";
import {parseMindmapTextDetailed, extractJsonText} from "./parse.ts";
import {serializeMindmap} from "./serialize.ts";

const root = new URL("../../", import.meta.url).pathname;
const read = (p) => readFileSync(root + p, "utf8");

test("external-AI artifacts exist and pin the PO rules (ADR 0067)", () => {
  const skill = read("public/prompts/kwanmind-map/SKILL.md");
  assert.match(skill, /^---\nname: kwanmind-map\ndescription: .+\n---/s);
  for (const banned of ["`im`", "`at`"]) assert.ok(skill.includes(banned), `SKILL must forbid ${banned}`);
  assert.match(skill, /60 topics/);
  assert.match(skill, /120 characters/);
  assert.match(skill, /600 characters/);
  assert.match(skill, /#map=/);
  assert.match(skill, /exactly one/i);
  const vi = read("public/prompts/prompt-vi.txt");
  const en = read("public/prompts/prompt-en.txt");
  for (const s of [vi, en]) {
    assert.match(s, /MindmapFile/);
    assert.match(s, /60/);
    assert.match(s, /#map=/);
    assert.match(s, /"langs"/);
  }
  assert.match(vi, /Chỉ trả JSON/);
  assert.match(en, /JSON only/);
});

test("the sample the prompts point at parses as a MindmapFile", () => {
  // ADR 0103: SAMPLE_FILE seeds en only on root + regions; sampleState() is the
  // parsed form (en filled for strict validation, stripped back off leaves).
  const state = sampleState();
  assert.ok(state.nodes.length > 1);
  assert.ok(state.langs.includes("vi") && state.langs.includes("en"));
});

test("ADR 0067 is present and rejects #map= output for external AI", () => {
  assert.ok(existsSync(root + "docs/adr/0067-external-ai-prompt-and-skill-import.md"));
  const adr = read("docs/adr/0067-external-ai-prompt-and-skill-import.md");
  assert.match(adr, /0067/);
  assert.match(adr, /#map=/);
  assert.match(adr, /OPML.*dự phòng|dự phòng.*OPML/s);
});

test("card copy uses plain-language lead with technical terms in parentheses (ADR 0067 decision 6)", () => {
  const strings = read("src/components/studio/strings-export.ts");
  for (const needle of [
    "Chép câu lệnh này dán vào ChatGPT/Claude",
    "Copy this prompt into ChatGPT/Claude",
    "Người rành: tải SKILL.md cho trợ lý có Skills (SKILL.md)",
    "Tải hướng dẫn cho trợ lý AI (SKILL.md)",
    "Download guide for AI assistants (SKILL.md)",
    "Chép câu lệnh dán vào ChatGPT… (prompt {lang})",
    "Copy prompt to paste into ChatGPT… (prompt {lang})",
    "Dán đoạn mã AI ngoài trả về vào đây (JSON)",
    "Paste the code block the external AI returned (JSON)",
    "Đoạn mã này còn lỗi, chưa lưu được: {detail}",
    "This code block still has an error and can't be saved yet: {detail}",
    "Đã chép. Mở ChatGPT/Claude, dán câu lệnh vào ô nhắn tin",
    "Copied. Open ChatGPT/Claude, paste the prompt into the message box",
  ]) assert.ok(strings.includes(needle), `missing copy: ${needle}`);
  // Privacy copy unchanged.
  assert.ok(strings.includes("Riêng tư: app không gửi gì đi."));
  assert.ok(strings.includes("Privacy: this app sends nothing."));
  const adr = read("docs/adr/0067-external-ai-prompt-and-skill-import.md");
  assert.match(adr, /dòng giải thích đời thường/);
  const panel = read("src/components/studio/JsonPanel.tsx");
  assert.ok(panel.indexOf("t.extAiLead") < panel.indexOf("t.extAiSkill"), "plain lead must sit above the download/copy buttons");
});

test("EU round-2 flow-21: paste toggle != Preview, empty Preview explains, copy failure shows prompt by hand", () => {
  const strings = read("src/components/studio/strings-export.ts");
  for (const needle of [
    "Dán đoạn mã AI ngoài trả về",
    "Paste code the external AI returned",
    "Chưa có đoạn mã nào để xem trước. Dán đoạn mã AI ngoài trả về vào ô dán trước.",
    "Nothing to preview yet. Paste the code the external AI returned into the paste box first.",
    "Chưa chép được câu lệnh. Hãy chọn và chép tay nội dung câu lệnh bên dưới.",
    "Couldn't copy the prompt. Select and copy the prompt text below by hand.",
    "Câu lệnh dán vào ChatGPT… (chép tay nếu nút chép không được)",
    "Prompt to paste into ChatGPT… (copy by hand if the Copy button fails)",
  ]) assert.ok(strings.includes(needle), `missing copy: ${needle}`);
  const panel = read("src/components/studio/JsonPanel.tsx");
  assert.match(panel, /t\.extAiPasteToggle/, "paste-box toggle must not reuse the Preview label");
  assert.ok(!/onClick=\{\(\) => previewExternal\(extRaw\)\} disabled/.test(panel), "Preview must stay clickable on an empty box so it can explain");
  assert.match(panel, /setExtError\(t\.extAiNeedPaste\)/);
  assert.match(panel, /setPromptCopyFailed\(true\)/);
  assert.match(panel, /data-testid="extai-prompt-fallback"/);
  assert.match(panel, /value=\{promptText\}/);
});

test("pasted AI output wrapped in ```json fences (with prose) parses", () => {
  const json = JSON.stringify(serializeMindmap(sampleState(), "vi").file);
  const wrapped = `Đây là bản đồ của bạn:\n\`\`\`json\n${json}\n\`\`\`\nMình đã tóm tắt ở trên nhé.`;
  assert.equal(extractJsonText(wrapped), json);
  const { state } = parseMindmapTextDetailed(wrapped);
  assert.ok(state.nodes.length > 1);
  // plain JSON and a bare fence also work
  assert.ok(parseMindmapTextDetailed(json).state.nodes.length > 1);
  assert.ok(parseMindmapTextDetailed(`\`\`\`\n${json}\n\`\`\``).state.nodes.length > 1);
});

test("AI paste variants that real chatbots emit still import (repro)", () => {
  const base = { title: { vi: "T" }, langs: ["vi"], root: { t: { vi: "Goc" }, d: { vi: "d" }, l: 1, c: [{ t: { vi: "Con" }, d: { vi: "d" }, l: 2, c: [] }] } };
  const j = JSON.stringify(base);
  const n = (raw) => parseMindmapTextDetailed(raw).state.nodes.length;
  assert.equal(n(`Here is your map:\n${j}\nHope this helps!`), 2, "prose around unfenced JSON");
  assert.equal(n('{"title":{"vi":"T",},"langs":["vi"],"root":{"t":{"vi":"Goc",},"d":{"vi":"d"},"l":1,"c":[{ "t":{"vi":"Con"},"d":{"vi":"d"},"l":2,"c":[],},],},}'), 2, "trailing commas");
  assert.equal(n("```json\n{\"example\":true}\n```\nReal map:\n```json\n" + j + "\n```"), 2, "later fence is the map");
  assert.equal(n("``` json\n" + j + "\n```"), 2, "fence with space");
  assert.equal(n(JSON.stringify({ mindmap: base })), 2, "wrapper object");
  const noLangs = { ...base }; delete noLangs.langs;
  assert.equal(n(JSON.stringify(noLangs)), 2, "infer missing langs");
  const strT = parseMindmapTextDetailed(JSON.stringify({ langs: ["vi"], title: "T", root: { t: "Goc", d: "d", l: 1, c: [{ t: "Con", l: 2, children: [{ t: "La", l: 3 }] }] } })).state;
  assert.equal(strT.nodes.length, 3, "string t/d + children alias");
  assert.equal(strT.nodes[0].text.vi, "Goc");
  assert.equal(strT.title.vi, "T");
  const partial = parseMindmapTextDetailed(JSON.stringify({ langs: ["vi", "en"], root: { t: { vi: "Goc" }, l: 1, c: [{ t: { en: "Child" }, l: 2, c: [] }] } })).state;
  assert.equal(partial.nodes.length, 2, "partial translations filled");
  assert.ok(partial.nodes[0].text.en, "missing lang filled from primary");
});

test("EU round-5 flow-21 point-5: destination folder picker in external-AI card, duplicate-name warning in preview (non-blocking)", () => {
  const strings = read("src/components/studio/strings-export.ts");
  for (const needle of ["Thư mục đích", "Destination folder", "đã có trong thư mục này", "already exists in this folder"]) assert.ok(strings.includes(needle), `missing copy: ${needle}`);
  const panel = read("src/components/studio/JsonPanel.tsx");
  assert.match(panel, /data-testid="extai-dest-folder"/);
  assert.match(panel, /extAiFolders/);
  assert.match(panel, /t\.extAiDuplicateWarn/);
  assert.match(panel, /onSaveExternalAi\(extRaw, extDestFolderId\)/);
  const studio = read("src/components/mindmap-studio.tsx");
  assert.match(studio, /saveExternalAi = \(raw: string, folderId: string \| null = null\)/);
  assert.match(studio, /extAiFolders=\{lib\.folders\}/);
});

test("truly invalid pasted text keeps a strict plain-language VI/EN error", () => {
  assert.throws(() => parseMindmapTextDetailed("không phải json"), /Nội dung dán không phải JSON/);
  assert.throws(() => parseMindmapTextDetailed("không phải json"), /Pasted content is not a valid map JSON/);
  assert.throws(() => parseMindmapTextDetailed('```json\n{"langs":[]}\n```'), /Nội dung dán không phải JSON/);
});
