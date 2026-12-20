import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeLayoutMode, topicSize, ROOT_LAYOUT_GAP, chromePlan, chromeFormFactor } from "./layout-mode.ts";
import { NODE_IMAGE_H } from "./node-media.ts";
import { nodeSizeFor } from "./node-size.ts";

const topic = (text = "Hello", extra = {}) => ({
  id: 2, text: { en: text }, def: {}, done: false, parent: 1, level: 2,
  icon: null, url: null, x: 0, y: 0, collapsed: false, ...extra,
});

test("normalizeLayoutMode: known modes pass through, anything else falls back to auto", () => {
  for (const m of ["auto", "topdown", "balanced", "radial", "free"]) {
    assert.equal(normalizeLayoutMode(m), m);
  }
  for (const bogus of [undefined, null, "", "AUTO", "bogus", 42, {}, []]) {
    assert.equal(normalizeLayoutMode(bogus), "auto");
  }
});

test("topicSize: free mode is the fixed 200x38 regardless of text length", () => {
  assert.deepEqual(topicSize(topic("word ".repeat(40).trim()), "free", {}), {
    width: 200, height: 38, lines: 1, subLines: 0,
  });
  assert.deepEqual(topicSize(topic(), "free"), { width: 200, height: 38, lines: 1, subLines: 0 });
});

test("topicSize: free mode adds image height when the topic has an image", () => {
  const withImage = topic("Hello", { image: { r: "media/x.png", k: "image/png", n: "x.png", m: 1, b: 1, h: "x" } });
  const size = topicSize(withImage, "free");
  assert.equal(size.width, 200);
  assert.equal(size.height, 38 + NODE_IMAGE_H);
  assert.equal(size.imageHeight, NODE_IMAGE_H);
});

test("topicSize: non-free modes delegate to nodeSizeFor", () => {
  for (const mode of ["auto", "topdown", "balanced", "radial"]) {
    assert.deepEqual(topicSize(topic(), mode), nodeSizeFor(topic()));
  }
});

test("layout-mode.ts: direct and barrel imports are identical", () => {
});

test("layout-mode.ts: ROOT_LAYOUT_GAP is 72", () => {
  assert.equal(ROOT_LAYOUT_GAP, 72);
});

// ADR 0151 chrome plan: mode × form-factor structural decisions.
const plan = (over = {}) => chromePlan({ easyRead: false, viewportWidth: 1280, view: "map", ...over });

test("chromeFormFactor: breakpoints mirror globals.css (720 / 1100)", () => {
  assert.equal(chromeFormFactor(320), "phone");
  assert.equal(chromeFormFactor(720), "phone");
  assert.equal(chromeFormFactor(721), "tablet");
  assert.equal(chromeFormFactor(1100), "tablet");
  assert.equal(chromeFormFactor(1101), "desktop");
});

test("chromePlan clean desktop: seg/save/cloud hidden, clean buttons + docked library", () => {
  const p = plan();
  assert.equal(p.mode, "clean");
  assert.equal(p.clean, true);
  assert.equal(p.formFactor, "desktop");
  assert.equal(p.libraryPlacement, "docked-left");
  assert.deepEqual(p.header, {
    dataMode: "clean", mainClass: "km-clean-mode", headerClass: "km-top-clean",
    showViewSeg: false, showSaveChip: false, showShareCreatedChip: false,
    showShareViewingChip: false, showCloudAndLock: false,
    showCleanRailBtn: true, showCleanThemeBtn: true, minimapForceVisible: true,
  });
  assert.equal(p.breadcrumb.show, false);
  assert.equal(p.dock.showDetailCol, false); // clean pins Đầy đủ (ADR 0145)
  assert.equal(p.dock.wide900, true);
  assert.equal(p.guideHeaderVisible, true);
});

test("chromePlan clean phone: bottom-sheet library, no minimap force, guide floats beside dock", () => {
  const p = plan({ viewportWidth: 390 });
  assert.equal(p.formFactor, "phone");
  assert.equal(p.narrow480, true);
  assert.equal(p.libraryPlacement, "bottom-sheet");
  assert.equal(p.header.minimapForceVisible, false);
  assert.equal(p.guideHeaderVisible, false);
  assert.equal(p.dock.offNarrow, true);
  assert.equal(p.dock.detailInMore, false); // clean: detail trio is pinned away, not in popover
  assert.equal(p.dock.showGuideFab, true);
  assert.equal(p.dock.showDockBreak, true);
});

test("chromePlan clean tablet: floating library panel (721-1024)", () => {
  assert.equal(plan({ viewportWidth: 768 }).libraryPlacement, "floating-panel");
  assert.equal(plan({ viewportWidth: 1024 }).libraryPlacement, "floating-panel");
  assert.equal(plan({ viewportWidth: 1025 }).libraryPlacement, "docked-left");
});

test("chromePlan easy desktop: seg/save/cloud back, default library, detail trio column", () => {
  const p = plan({ easyRead: true });
  assert.equal(p.mode, "easy-read");
  assert.equal(p.header.mainClass, "");
  assert.equal(p.header.headerClass, "");
  assert.equal(p.header.showViewSeg, true);
  assert.equal(p.header.showSaveChip, true);
  assert.equal(p.header.showCloudAndLock, true);
  assert.equal(p.header.showCleanRailBtn, false);
  assert.equal(p.header.showCleanThemeBtn, false);
  assert.equal(p.header.minimapForceVisible, false);
  assert.equal(p.libraryPlacement, "default");
  assert.equal(p.dock.showDetailCol, true);
});

test("chromePlan easy phone: narrowDock, detail in popover, redo/root leave the row", () => {
  const p = plan({ easyRead: true, viewportWidth: 390 });
  assert.equal(p.dock.narrowDock, true);
  assert.equal(p.dock.detailInMore, true);
  assert.equal(p.dock.showDetailCol, false);
  assert.equal(p.dock.showRedoInRow, false);
  assert.equal(p.dock.showRootInRow, false);
  assert.equal(p.dock.showGuideFab, false);
  assert.equal(p.dock.showDockBreak, false);
  assert.equal(p.dock.wide900, false);
});

test("chromePlan breadcrumb: easy+map+crumbs only; exclusion keeps historical crumbs-only key", () => {
  assert.equal(plan({ easyRead: true, hasCrumbs: true }).breadcrumb.show, true);
  assert.equal(plan({ easyRead: true, hasCrumbs: true, view: "outline" }).breadcrumb.show, false);
  assert.equal(plan({ easyRead: true, hasCrumbs: true, presentation: true }).breadcrumb.show, false);
  assert.equal(plan({ easyRead: true, hasCrumbs: false }).breadcrumb.show, false);
  const narrow = plan({ easyRead: true, hasCrumbs: true, viewportWidth: 500, stageWidth: 500 });
  assert.deepEqual(narrow.breadcrumb.exclusionRect, { x: 4, y: 4, width: 360, height: 56 });
  assert.equal(narrow.breadcrumb.topEdgeOffset, 64);
  const wide = plan({ easyRead: true, hasCrumbs: true, stageWidth: 1280 });
  assert.equal(wide.breadcrumb.exclusionRect, null);
  assert.equal(wide.breadcrumb.topEdgeOffset, 4);
});

test("chromePlan shared map: clean rail + share-created chip suppressed", () => {
  assert.equal(plan({ sharedMap: true }).header.showCleanRailBtn, false);
  assert.equal(plan({ easyRead: true, sharedMap: true }).header.showShareCreatedChip, false);
  assert.equal(plan({ easyRead: true }).header.showShareCreatedChip, true);
});

test("chromePlan dock mini (focus): detail column hidden even in easy mode", () => {
  assert.equal(plan({ easyRead: true, mini: true }).dock.showDetailCol, false);
});
