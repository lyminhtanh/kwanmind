import assert from "node:assert/strict";
import { test } from "node:test";
import { STYLE_GALLERY, galleryStyleById, isGalleryStyleId } from "./style-gallery.ts";
import {
  parseCanvasStyles,
  selectCanvasStyle,
  selectedGalleryStyle,
  paletteContrast,
  defaultCanvasStylesState,
} from "./canvas-styles.ts";

test("gallery ships 12 styles with unique ids and VI/EN names", () => {
  assert.equal(STYLE_GALLERY.length, 12);
  assert.equal(new Set(STYLE_GALLERY.map((s) => s.id)).size, 12);
  for (const s of STYLE_GALLERY) {
    assert.ok(s.nameVi && s.nameEn, s.id);
    assert.ok(isGalleryStyleId(s.id));
  }
  assert.equal(galleryStyleById("nope"), null);
});

test("every gallery palette passes the 4.5:1 contrast gate (ADR 0033/0039)", () => {
  for (const s of STYLE_GALLERY) {
    const c = paletteContrast(s.colors);
    assert.ok(c.nodeOnNode >= 4.5, `${s.id} nodeOnNode ${c.nodeOnNode}`);
    assert.ok(c.nodeOnStage >= 4.5, `${s.id} nodeOnStage ${c.nodeOnStage}`);
  }
});

test("selecting a gallery style stores gallery:<id> without a custom slot", () => {
  const base = defaultCanvasStylesState();
  const next = selectCanvasStyle(base, "gallery:forest");
  assert.equal(next.selected, "gallery:forest");
  assert.equal(next.styles.length, 0);
  assert.equal(selectedGalleryStyle(next)?.id, "forest");
  // unknown gallery id is rejected, state unchanged
  assert.equal(selectCanvasStyle(base, "gallery:nope"), base);
});

test("parseCanvasStyles keeps a known gallery selection and drops unknown ones to mono", () => {
  const good = parseCanvasStyles(JSON.stringify({ v: 1, selected: "gallery:ocean", styles: [] }));
  assert.equal(good.selected, "gallery:ocean");
  const bad = parseCanvasStyles(JSON.stringify({ v: 1, selected: "gallery:ghost", styles: [] }));
  assert.equal(bad.selected, "mono");
});
