import assert from "node:assert/strict";
import { test } from "node:test";
import {
  STYLE_SHEETS,
  assignBranchColors,
  isStyleSheetId,
  lineColorFor,
  shadeByLevel,
  styleSheetById,
  styleSheetPassesContrast,
} from "./style-sheet.ts";
import {
  defaultCanvasStylesState,
  parseCanvasStyles,
  selectCanvasStyle,
  selectedStyleSheet,
} from "./canvas-styles.ts";
import { buildMapSvg, nodePaint, connectorStroke } from "./export-image.ts";
import { contrastRatio } from "./canvas-styles.ts";
import { autoLayout, sampleState } from "./mindmap.ts";

test("ships 4 sheets with unique ids, VI/EN names, Kwanmind-only names", () => {
  assert.equal(STYLE_SHEETS.length, 4);
  assert.equal(new Set(STYLE_SHEETS.map((s) => s.id)).size, 4);
  assert.deepEqual(STYLE_SHEETS.map((s) => s.id), ["branch-fill", "night-outline", "colour-lines", "slate-steel"]);
  for (const s of STYLE_SHEETS) {
    assert.ok(s.nameVi && s.nameEn, s.id);
    assert.ok(isStyleSheetId(s.id));
    assert.ok(s.branchColors.length >= 1);
  }
  assert.equal(styleSheetById("nope"), null);
});

test("every sheet passes the extended 7:1 gate incl. branch text (ADR 0069)", () => {
  for (const s of STYLE_SHEETS) {
    assert.ok(styleSheetPassesContrast(s), s.id);
    assert.ok(contrastRatio(s.colors.nodeText, s.colors.nodeBg) >= 7, s.id);
    assert.ok(contrastRatio(s.colors.nodeText, s.colors.bg) >= 7, s.id);
    for (const bc of s.branchColors) {
      for (let level = 1; level <= 4; level++) {
        const bg = shadeByLevel(bc.bg, level);
        assert.ok(contrastRatio(bc.text, bg) >= 7, `${s.id} L${level} ${bg}`);
      }
    }
  }
});

test("assignBranchColors: sequential top-level, descendants inherit dimmed", () => {
  const nodes = [
    { id: 1, parent: 0 },
    { id: 2, parent: 1 }, { id: 3, parent: 1 }, { id: 4, parent: 1 },
    { id: 5, parent: 2 }, { id: 6, parent: 5 },
    { id: 7, parent: 0 }, { id: 8, parent: 7 },
  ];
  const sheet = STYLE_SHEETS[0];
  const a = assignBranchColors(nodes, sheet);
  assert.equal(a.has(1), false);
  assert.equal(a.has(7), false);
  assert.equal(a.get(2).branchIndex, 0); assert.equal(a.get(2).level, 1);
  assert.equal(a.get(3).branchIndex, 1);
  assert.equal(a.get(4).branchIndex, 2);
  assert.equal(a.get(8).branchIndex, 3); // second root's branch continues sequence
  assert.equal(a.get(5).branchIndex, 0); assert.equal(a.get(5).level, 2);
  assert.equal(a.get(6).branchIndex, 0); assert.equal(a.get(6).level, 3);
  assert.notEqual(a.get(5).bg, a.get(2).bg);
  assert.equal(a.get(5).bg, shadeByLevel(a.get(2).bg, 2));
  // palette wraps modulo its length
  const many = [{ id: 1, parent: 0 }, ...Array.from({ length: 9 }, (_, i) => ({ id: 10 + i, parent: 1 }))];
  const b = assignBranchColors(many, sheet);
  assert.equal(b.get(18).branchIndex, 8);
  assert.equal(b.get(18).bg, sheet.branchColors[0].bg);
});

test("connector line colour reaches 3:1 on the stage in every mode", () => {
  for (const s of STYLE_SHEETS) {
    for (const bc of s.branchColors) {
      assert.ok(contrastRatio(lineColorFor(bc.bg, s.colors.bg), s.colors.bg) >= 3, s.id);
    }
  }
});

test("sheet selection round-trips as sheet:<id> on this device only", () => {
  const st = selectCanvasStyle(defaultCanvasStylesState(), "sheet:branch-fill");
  assert.equal(st.selected, "sheet:branch-fill");
  assert.equal(selectedStyleSheet(st).id, "branch-fill");
  const parsed = parseCanvasStyles(JSON.stringify(st));
  assert.equal(parsed.selected, "sheet:branch-fill");
  assert.equal(selectCanvasStyle(defaultCanvasStylesState(), "sheet:nope").selected, "mono");
  assert.equal(parseCanvasStyles(JSON.stringify({ v: 1, selected: "sheet:nope", styles: [] })).selected, "mono");
});

test("PNG export keeps branch colours (preview = export parity, ADR 0069)", () => {
  const state = autoLayout(sampleState(), 3);
  const svg = buildMapSvg(state, {
    lang: "vi", maxLevel: 3,
    palette: { ...STYLE_SHEETS[0].colors, sheet: { mode: "fill", branchColors: STYLE_SHEETS[0].branchColors } },
  });
  const first = STYLE_SHEETS[0].branchColors[0].bg;
  assert.ok(svg.includes(`fill="${first}"`), "branch head filled with branch colour");
  assert.ok(svg.includes(`stroke="${lineColorFor(first, STYLE_SHEETS[0].colors.bg)}"`), "connector uses branch line");
  // slate: single connector colour, no per-branch hues
  const slateSvg = buildMapSvg(state, {
    lang: "vi", maxLevel: 3,
    palette: { ...STYLE_SHEETS[3].colors, sheet: { mode: "slate", branchColors: STYLE_SHEETS[3].branchColors } },
  });
  assert.ok(!slateSvg.includes(STYLE_SHEETS[0].branchColors[1].bg));
});

test("nodePaint per mode: fill carries text, lines keeps node colours", () => {
  const sheet = STYLE_SHEETS[0];
  const a = { branchIndex: 0, level: 1, bg: "#8c1d18", text: "#ffffff", line: "#8c1d18" };
  const fillPal = { ...sheet.colors, sheet: { mode: sheet.mode, branchColors: sheet.branchColors } };
  assert.deepEqual(nodePaint(fillPal, false, a), { fill: "#8c1d18", text: "#ffffff", stroke: "#8c1d18", width: 1.5 });
  const linesPal = { ...STYLE_SHEETS[2].colors, sheet: { mode: "lines", branchColors: STYLE_SHEETS[2].branchColors } };
  const lp = nodePaint(linesPal, false, a);
  assert.equal(lp.fill, linesPal.nodeBg);
  assert.equal(connectorStroke(linesPal, a), a.line);
  assert.equal(connectorStroke({ ...linesPal, sheet: { mode: "slate", branchColors: linesPal.sheet.branchColors } }, a), linesPal.line);
});
