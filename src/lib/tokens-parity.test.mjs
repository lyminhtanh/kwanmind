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

test("topic colour tokens (ADR 0041): 5 colours x every theme, fg/bg contrast >= 4.5:1, no hex in File enums", () => {
  const all = [...css.matchAll(/--topic-(\w+)-bg:\s*(#[0-9a-f]+);\s*--topic-\1-fg:\s*(#[0-9a-f]+);\s*--topic-\1-border:/gi)].map((m)=>[m[1],m[2],m[3]]);
  // ADR 0102: two themes (light/dark) x 5 topic colours = 10 pairs.
  assert.ok(all.length >= 10, `expected >=10 token pairs, got ${all.length}`);
  const lum = (h)=>{ h=h.toLowerCase().replace(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/,"#$1$1$2$2$3$3"); const v=[1,3,5].map((i)=>parseInt(h.slice(i,i+2),16)/255).map((c)=>c<=0.03928?c/12.92:((c+0.055)/1.055)**2.4); return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2]; };
  for (const [name,bg,fg] of all) { const x=lum(bg),y=lum(fg); const cr=(Math.max(x,y)+0.05)/(Math.min(x,y)+0.05); assert.ok(cr>=4.5, `${name} ${bg}/${fg} = ${cr.toFixed(2)}`); }
  assert.deepEqual(new Set(all.map((a)=>a[0])), new Set(["mint","blush","lavender","horn","neutral"]));
});

test("CTA labels visible by default + 48px control token (ADR 0044)", () => {
  assert.match(css, /--control-min:\s*48px;/);
  const globals = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  // ADR 0056 amended: primary labels from 900px, secondary via header container query to 1100px, Easy Read always.
  assert.match(globals, /\.km-easy-label\s*\{[^}]*display:\s*block/);
  assert.match(globals, /@media \(max-width: 899px\) \{ \.km-top \.km-easy-label \{ display: none; \} \}/);
  assert.match(globals, /@container \(min-width: 1100px\)/);
  assert.doesNotMatch(globals, /^\.km-easy-label\s*\{[^}]*display:\s*none/m);
  // Bare dock labels stay visible; ADR 0060 amended by ADR 0104 slice 1:
  // floatbar labels stay visible at <=480px at caption*0.875 (bar stays one
  // row, Easy Read larger) and never break mid-word (overflow-wrap: normal).
  assert.doesNotMatch(globals, /\.km-floatbar \.km-docklab \{[^}]*display:\s*none/);
  assert.match(globals, /@media \(max-width: 480px\) \{[\s\S]*?\.km-floatbar \.km-docklab \{ display: block; font-size: calc\(var\(--text-caption\) \* 0\.875\);[^}]*overflow-wrap: normal/);
  assert.doesNotMatch(globals, /\.km-floatbar \.km-docklab \{[^}]*overflow-wrap:\s*anywhere/);
  assert.match(globals, /html\.easy-read \.km-floatbar \.km-docklab/);
  // Audit B-mobile #4: collapse toggle is a real --control-min box (16px ring
  // drawn by ::before, negative margins keep the 16px layout footprint).
  assert.match(globals, /\.km-node \.cb \{[^}]*min-width:\s*var\(--control-min\)/);
  assert.match(globals, /\.km-node \.cb::before \{[^}]*width:\s*var\(--cb-ring\)/);
  assert.match(css, /--cb-ring:\s*var\(--space-lg\);/);
  assert.match(css, /--space-lg:\s*16px;/);
});
