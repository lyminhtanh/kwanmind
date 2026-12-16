import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const dir = "src/components/studio";
const entry = /([A-Za-z_][A-Za-z0-9_]*)\s*:\s*"((?:\\.|[^"\\])*)"/g;

function parseSlice(text) {
  const all = [...text.matchAll(entry)];
  assert.equal(all.length % 2, 0, "slice must have paired VI/EN entries");
  const half = all.length / 2;
  return {
    vi: new Map(all.slice(0, half).map((m) => [m[1], m[2]])),
    en: new Map(all.slice(half).map((m) => [m[1], m[2]])),
  };
}

test("strings slices: VI/EN parity, no duplicate keys, assembly covers every slice", () => {
  const slices = readdirSync(dir).filter((f) => /^strings-.+\.ts$/.test(f));
  assert.ok(slices.length >= 5, `expected per-feature slices, got ${slices.length}`);
  const assembly = readFileSync(join(dir, "strings.ts"), "utf8");
  const seen = new Set();
  for (const file of slices) {
    const { vi, en } = parseSlice(readFileSync(join(dir, file), "utf8"));
    assert.deepEqual([...en.keys()], [...vi.keys()], `${file}: VI/EN key order parity`);
    for (const k of vi.keys()) {
      assert.ok(!seen.has(k), `duplicate key across slices: ${k}`);
      seen.add(k);
    }
    const name = file.replace(/^strings-/, "").replace(/\.ts$/, "");
    assert.ok(assembly.includes(`...${name}Vi`), `strings.ts must spread ${name}Vi`);
    assert.ok(assembly.includes(`...${name}En`), `strings.ts must spread ${name}En`);
  }
  assert.ok(seen.size > 800, `expected the full dictionary, got ${seen.size} keys`);
});
