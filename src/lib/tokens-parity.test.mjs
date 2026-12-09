import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { STAGE_EXPORT_PALETTES } from "./export-image.ts";

const css = readFileSync(new URL("../app/tokens.css", import.meta.url), "utf8");

function paletteBlock(key) {
  const start = css.indexOf(`.km-stage[data-s="${key}"]`);
  assert.ok(start >= 0, key);
  return css.slice(start, css.indexOf("}", start));
}

function varOf(block, name) {
  const m = block.match(new RegExp(`${name}:\\s*([^;]+);`));
  assert.ok(m, name);
  return m[1].trim().toLowerCase();
}

const norm = (hex) =>
  hex.toLowerCase().replace(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/, "#$1$1$2$2$3$3");

test("canvas palettes in tokens.css match STAGE_EXPORT_PALETTES in export-image.ts", () => {
  const map = [
    ["sky", "sky", "--stage-bg", "bg"],
    ["sky", "sky", "--node-bg", "nodeBg"],
    ["sky", "sky", "--node-text", "nodeText"],
    ["sky", "sky", "--edge", "line"],
    ["sky", "sky", "--root", "root"],
    ["sky", "sky", "--progress", "progress"],
    ["warm", "warm", "--stage-bg", "bg"],
    ["warm", "warm", "--node-bg", "nodeBg"],
    ["warm", "warm", "--node-text", "nodeText"],
    ["warm", "warm", "--edge", "line"],
    ["warm", "warm", "--root", "root"],
    ["warm", "warm", "--progress", "progress"],
    ["night", "night", "--stage-bg", "bg"],
    ["night", "night", "--node-bg", "nodeBg"],
    ["night", "night", "--node-text", "nodeText"],
    ["night", "night", "--edge", "line"],
    ["night", "night", "--root", "root"],
    ["night", "night", "--progress", "progress"],
    ["sky", "sky", "--hull-line", "hullLine"],
    ["sky", "sky", "--hull-fill", "hullFill"],
    ["warm", "warm", "--hull-line", "hullLine"],
    ["warm", "warm", "--hull-fill", "hullFill"],
    ["night", "night", "--hull-line", "hullLine"],
    ["night", "night", "--hull-fill", "hullFill"],
  ];
  for (const [pal, , cssVar, tsKey] of map) {
    assert.equal(norm(varOf(paletteBlock(pal), cssVar)), norm(STAGE_EXPORT_PALETTES[pal][tsKey]), `${pal} ${cssVar}`);
  }
});

test("the stage radius token is 0 (full-bleed, PO-CS)", () => {
  assert.match(css, /--radius-stage:\s*0;/);
});

test("mono stage maps to the semantic theme tokens", () => {
  const monoStart = css.indexOf(".km-stage {");
  const mono = css.slice(monoStart, css.indexOf("}", monoStart));
  assert.equal(varOf(mono, "--stage-bg"), "var(--surface)");
  assert.equal(varOf(mono, "--node-bg"), "var(--bg)");
  assert.equal(varOf(mono, "--node-text"), "var(--ink)");
  assert.equal(varOf(mono, "--edge"), "var(--muted)");
  assert.equal(varOf(mono, "--root"), "var(--accent)");
  assert.equal(varOf(mono, "--progress"), "var(--accent)");
  assert.equal(varOf(mono, "--hull-line"), "var(--accent)");
  assert.equal(varOf(mono, "--hull-fill"), "var(--chip)");
});
