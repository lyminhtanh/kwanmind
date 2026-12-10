import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { test } from "node:test";
import { SAMPLE_FILE, parseMindmapDetailed } from "./mindmap.ts";

const root = new URL("../../", import.meta.url).pathname;
const read = (p) => readFileSync(root + p, "utf8");

test("external-AI artifacts exist and pin the PO rules (ADR 0065)", () => {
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

test("ADR 0065 is present and rejects #map= output for external AI", () => {
  assert.ok(existsSync(root + "docs/adr/0065-external-ai-prompt-and-skill-import.md"));
  const adr = read("docs/adr/0065-external-ai-prompt-and-skill-import.md");
  assert.match(adr, /0065/);
  assert.match(adr, /#map=/);
  assert.match(adr, /OPML.*dự phòng|dự phòng.*OPML/s);
});
