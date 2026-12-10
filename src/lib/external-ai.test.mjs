import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { test } from "node:test";
import { SAMPLE_FILE, parseMindmapDetailed, parseMindmapTextDetailed, extractJsonText } from "./mindmap.ts";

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
  const { state } = parseMindmapDetailed(SAMPLE_FILE);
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
  const strings = read("src/components/studio/strings.ts");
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

test("pasted AI output wrapped in ```json fences (with prose) parses", () => {
  const json = JSON.stringify(SAMPLE_FILE);
  const wrapped = `Đây là bản đồ của bạn:\n\`\`\`json\n${json}\n\`\`\`\nMình đã tóm tắt ở trên nhé.`;
  assert.equal(extractJsonText(wrapped), json);
  const { state } = parseMindmapTextDetailed(wrapped);
  assert.ok(state.nodes.length > 1);
  // plain JSON and a bare fence also work
  assert.ok(parseMindmapTextDetailed(json).state.nodes.length > 1);
  assert.ok(parseMindmapTextDetailed(`\`\`\`\n${json}\n\`\`\``).state.nodes.length > 1);
});

test("truly invalid pasted text keeps a strict plain-language VI/EN error", () => {
  assert.throws(() => parseMindmapTextDetailed("không phải json"), /Nội dung dán không phải JSON/);
  assert.throws(() => parseMindmapTextDetailed("không phải json"), /Pasted content is not a valid map JSON/);
  assert.throws(() => parseMindmapTextDetailed('```json\n{"langs":[]}\n```'), /Nội dung dán không phải JSON/);
});
