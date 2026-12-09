import assert from "node:assert/strict";
import { test } from "node:test";
import {
  contrastRatio,
  createCustomStyle,
  deleteCustomStyle,
  normalizeCanvasColors,
  normalizeHexColor,
  paletteContrast,
  palettePassesContrast,
  MIN_TEXT_CONTRAST,
  updateCustomStyle,
  parseCanvasStyles,
  selectCanvasStyle,
  uniqueStyleName,
} from "./canvas-styles.ts";

const good = {
  bg: "#ffffff",
  nodeBg: "#ffffff",
  nodeText: "#000000",
  line: "#445566",
  root: "#778899",
  progress: "#aabbcc",
};

test("normalizeHexColor expands short hex, lowercases, rejects junk", () => {
  assert.equal(normalizeHexColor("#AbC"), "#aabbcc");
  assert.equal(normalizeHexColor(" #AABBCC "), "#aabbcc");
  assert.equal(normalizeHexColor("#abcd"), null);
  assert.equal(normalizeHexColor("red"), null);
  assert.equal(normalizeHexColor(42), null);
});

test("normalizeCanvasColors requires all six valid hex values", () => {
  assert.deepEqual(normalizeCanvasColors({ ...good, bg: "#FFF" }), {
    ...good,
    bg: "#ffffff",
  });
  assert.equal(normalizeCanvasColors({ ...good, line: "blue" }), null);
  const missing = { ...good };
  delete missing.progress;
  assert.equal(normalizeCanvasColors(missing), null);
});

test("parseCanvasStyles falls back on corrupt data and drops invalid entries", () => {
  assert.deepEqual(parseCanvasStyles(null), { v: 1, selected: "mono", styles: [] });
  assert.deepEqual(parseCanvasStyles("not json"), { v: 1, selected: "mono", styles: [] });
  assert.deepEqual(parseCanvasStyles(JSON.stringify({ v: 2, styles: [] })), {
    v: 1,
    selected: "mono",
    styles: [],
  });
  const parsed = parseCanvasStyles(
    JSON.stringify({
      v: 1,
      selected: "custom:gone",
      styles: [
        { id: "a", name: " Đẹp ", colors: good },
        { id: "b", name: "Hỏng", colors: { ...good, bg: "oops" } },
        { id: "", name: "Không id", colors: good },
      ],
    }),
  );
  assert.equal(parsed.styles.length, 1);
  assert.equal(parsed.styles[0].name, "Đẹp");
  assert.equal(parsed.selected, "mono");
});

test("create/select/delete: cap 20, duplicate names suffix, deleting selected falls back to mono", () => {
  let state = parseCanvasStyles(null);
  state = createCustomStyle(state, "Phong cách mới", good, "id-1");
  assert.equal(state.selected, "custom:id-1");
  assert.equal(state.styles[0].name, "Phong cách mới");
  const second = createCustomStyle(state, "Phong cách mới", good, "id-2");
  assert.equal(second.styles[1].name, "Phong cách mới 2");
  assert.equal(uniqueStyleName(second, "Phong cách mới"), "Phong cách mới 3");
  let full = state;
  for (let i = 2; i <= 20; i++) {
    full = createCustomStyle(full, `S${i}`, good, `id-${i}`);
  }
  assert.equal(full.styles.length, 20);
  assert.equal(createCustomStyle(full, "Extra", good, "id-21"), null);
  const stillSelected = selectCanvasStyle(full, "custom:id-1");
  const afterDelete = deleteCustomStyle(stillSelected, "id-1");
  assert.equal(afterDelete.selected, "mono");
  assert.equal(afterDelete.styles.length, 19);
  const keptOther = deleteCustomStyle(stillSelected, "id-20");
  assert.equal(keptOther.selected, "custom:id-1");
});

test("contrastRatio and paletteContrast match known values", () => {
  assert.ok(Math.abs(contrastRatio("#000000", "#ffffff") - 21) < 0.01);
  assert.ok(Math.abs(contrastRatio("#ffffff", "#ffffff") - 1) < 0.01);
  const vivid = paletteContrast({
    bg: "#ffffff",
    nodeBg: "#ffffff",
    nodeText: "#000000",
    line: "#000000",
    root: "#000000",
    progress: "#000000",
  });
  assert.ok(vivid.nodeOnNode > 20 && vivid.nodeOnStage > 20);
  const washed = paletteContrast({
    bg: "#eeeeee",
    nodeBg: "#ffffff",
    nodeText: "#dddddd",
    line: "#000000",
    root: "#000000",
    progress: "#000000",
  });
  assert.ok(washed.nodeOnNode < 4.5);
});

test("ADR 0042 gate: create/update/parse refuse or drop palettes below 7:1", () => {
  assert.equal(MIN_TEXT_CONTRAST, 7);
  const washedOut = { ...good, nodeText: "#dddddd" }; // ~1.4:1
  assert.equal(palettePassesContrast(washedOut), false);
  assert.equal(createCustomStyle(parseCanvasStyles(null), "X", washedOut, "x1"), null);
  const created = createCustomStyle(parseCanvasStyles(null), "ok", good, "ok1");
  assert.ok(created);
  assert.equal(updateCustomStyle(created, "ok1", "ok", washedOut), null);
  const legacy = JSON.stringify({
    v: 1, selected: "custom:old",
    styles: [
      { id: "old", name: "Old low", colors: washedOut },
      { id: "keep", name: "Keep", colors: good },
    ],
  });
  const parsed = parseCanvasStyles(legacy);
  assert.deepEqual(parsed.styles.map((s) => s.id), ["keep"]);
  assert.equal(parsed.selected, "mono");
});
