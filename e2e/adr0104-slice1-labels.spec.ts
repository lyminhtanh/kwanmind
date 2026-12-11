import { expect, test } from "@playwright/test";

// ADR 0104 lát 1: at 360px no floatbar/dock label breaks mid-word or
// vertically per syllable. Labels size their buttons (width:auto over the
// --control-min floor) and wrap only at word boundaries (overflow-wrap:normal,
// never anywhere), reading in full within one row for the floatbar.

test("ADR 0104 slice 1: 360px floatbar labels intact, one row, inside viewport", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  const node = page.locator('[data-node-id="2"]');
  await expect(node).toBeVisible();
  const box = await node.boundingBox();
  if (!box) throw new Error("node missing");
  // Selection is on pointerdown; fire at the node centre on the stage (same as ADR 0060 tests).
  // CI can be slow to settle after goto, so retry the pair until the bar shows.
  const bar = page.locator(".km-floatbar");
  await expect
    .poll(async () => {
      await page.evaluate(
        (a) => {
          document.querySelector(a.sel)?.dispatchEvent(
            new PointerEvent("pointerdown", { pointerId: 91, clientX: a.cx, clientY: a.cy, bubbles: true, pointerType: "touch" }),
          );
          document.querySelector(a.sel)?.dispatchEvent(
            new PointerEvent("pointerup", { pointerId: 91, clientX: a.cx, clientY: a.cy, bubbles: true, pointerType: "touch" }),
          );
        },
        { cx: box.x + box.width / 2, cy: box.y + box.height / 2, sel: '[data-node-id="2"]' },
      );
      return bar.isVisible().catch(() => false);
    }, { timeout: 15000, intervals: [500] })
    .toBe(true);
  const labels = await bar.locator(".km-docklab").evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return {
        text: el.textContent?.trim() ?? "",
        height: r.height,
        lineHeight: parseFloat(cs.lineHeight) || r.height,
        overflowWrap: cs.overflowWrap,
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
      };
    }),
  );
  expect(labels.length).toBeGreaterThanOrEqual(3);
  for (const label of labels) {
    expect(label.overflowWrap, label.text).not.toBe("anywhere");
    // Full label fits its button: no clipped/vertical per-syllable break.
    expect(label.scrollWidth, label.text).toBeLessThanOrEqual(label.clientWidth + 1);
    expect(label.height, label.text).toBeLessThanOrEqual(label.lineHeight * 2 + 2);
  }
  const texts = labels.map((l) => l.text);
  expect(texts).toContain("Thêm Chủ đề con");
  expect(texts).toContain("Nhánh tập trung");
  const barBox = await bar.boundingBox();
  if (!barBox) throw new Error("floatbar missing");
  expect(barBox.x).toBeGreaterThanOrEqual(0);
  expect(barBox.x + barBox.width).toBeLessThanOrEqual(360);
  // One row: every floatbar button shares (nearly) the same vertical centre.
  const centers = await bar.locator("> button, .km-popwrap > button").evaluateAll((els) =>
    els.map((el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; }),
  );
  const spread = Math.max(...centers) - Math.min(...centers);
  expect(spread).toBeLessThanOrEqual(4);
});

test("ADR 0104 slice 1: 360px dock labels never break mid-word", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await expect(page.locator(".km-dock")).toBeVisible();
  const labels = await page.locator(".km-dock .km-docklab").evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return {
        text: el.textContent?.trim() ?? "",
        height: r.height,
        lineHeight: parseFloat(cs.lineHeight) || r.height,
        overflowWrap: cs.overflowWrap,
      };
    }).filter((l) => l.text.length > 0),
  );
  expect(labels.length).toBeGreaterThan(0);
  for (const label of labels) {
    expect(label.overflowWrap, label.text).not.toBe("anywhere");
    // At most two lines of label text at 360px.
    expect(label.height, label.text).toBeLessThanOrEqual(label.lineHeight * 2 + 2);
  }
});
