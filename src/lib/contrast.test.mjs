import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { contrastRatio } from "./canvas-styles.ts";

// ADR 0042 contrast gate: parse the real tokens.css and assert every
// readable-text pair reaches 7:1 and every meaningful non-text pair 3:1,
// in all three themes (light / dark / contrast). Auto-dark duplicates the
// dark block, so it is covered by the same values.
const css = readFileSync(new URL("../app/tokens.css", import.meta.url), "utf8");

const primitives = {};
for (const m of css.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{3,6})\s*;/g)) {
  primitives[m[1]] = m[2].toLowerCase();
}
function blockVars(anchor) {
  const start = css.indexOf(anchor);
  assert.ok(start >= 0, anchor);
  const end = css.indexOf("\n}", start);
  const body = css.slice(start, end);
  const out = {};
  const raw = {};
  for (const m of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) raw[m[1]] = m[2].trim().toLowerCase();
  const resolve = (v, depth = 0) => {
    const ref = /^var\(--([\w-]+)\)$/.exec(v);
    if (!ref || depth > 4) return v;
    return resolve(raw[ref[1]] ?? primitives[ref[1]] ?? v, depth + 1);
  };
  for (const [k, v] of Object.entries(raw)) out[k] = resolve(v);
  return out;
}
const THEMES = {
  light: blockVars(":root {\n  --bg:"),
  dark: blockVars(':root[data-theme="dark"]'),
  contrast: blockVars(':root[data-theme="contrast"]'),
};
const TEXT_FGS = ["ink", "muted", "danger", "success", "accent"];
const TEXT_BGS = ["bg", "surface", "chip"];

test("ADR 0042: theme text pairs >= 7:1 on bg/surface/chip in light/dark/contrast", () => {
  const lines = [];
  for (const [theme, vars] of Object.entries(THEMES)) {
    for (const fg of TEXT_FGS) for (const bg of TEXT_BGS) {
      const r = contrastRatio(vars[fg], vars[bg]);
      lines.push(`${theme} ${fg}/${bg}=${r.toFixed(2)}`);
      assert.ok(r >= 7, `${theme} ${fg} (${vars[fg]}) on ${bg} (${vars[bg]}) = ${r.toFixed(2)} < 7`);
    }
    const onAccent = contrastRatio(vars["on-accent"], vars.accent);
    assert.ok(onAccent >= 7, `${theme} on-accent/accent = ${onAccent.toFixed(2)}`);
    const soft = contrastRatio(vars["on-accent-soft"], vars["accent-soft"]);
    assert.ok(soft >= 7, `${theme} on-accent-soft/accent-soft = ${soft.toFixed(2)}`);
    lines.push(`${theme} on-accent/accent=${onAccent.toFixed(2)} soft=${soft.toFixed(2)}`);
  }
  console.log("contrast theme pairs:", lines.join(" | "));
});

test("ADR 0042: gallery/mono node text >= 7:1, edge/root/progress >= 3:1 (non-text)", () => {
  const stages = { mono: THEMES.light, monoDark: THEMES.dark };
  // mono maps semantic tokens; gallery blocks are fixed palettes.
  for (const key of ["sky", "warm", "night"]) {
    const b = blockVars(`.km-stage[data-s="${key}"]`);
    stages[key] = { bg: b["stage-bg"], surface: b["stage-bg"], chip: b["node-bg"], ink: b["node-text"], accent: b.root, edge: b.edge, root: b.root, progress: b.progress, "stage-bg": b["stage-bg"], "node-bg": b["node-bg"], "node-text": b["node-text"] };
  }
  const lines = [];
  for (const [name, s] of Object.entries(stages)) {
    const nodeBg = s["node-bg"] ?? s.bg, stageBg = s["stage-bg"] ?? s.surface, nodeText = s["node-text"] ?? s.ink;
    for (const [label, bg] of [["nodeBg", nodeBg], ["stageBg", stageBg]]) {
      const r = contrastRatio(nodeText, bg);
      assert.ok(r >= 7, `${name} nodeText/${label} = ${r.toFixed(2)} < 7`);
    }
    for (const k of ["edge", "root", "progress"]) {
      const v = s[k] ?? s.accent;
      for (const [label, bg] of [["nodeBg", nodeBg], ["stageBg", stageBg]]) {
        const r = contrastRatio(v, bg);
        lines.push(`${name} ${k}/${label}=${r.toFixed(2)}`);
        assert.ok(r >= 3, `${name} ${k}/${label} = ${r.toFixed(2)} < 3`);
      }
    }
  }
  console.log("contrast non-text pairs:", lines.join(" | "));
});
