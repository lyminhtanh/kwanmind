import { expect, test } from "@playwright/test";

// ADR 0094: gated read-only minimap — absent at Fit/small widths, present
// when zoomed into a large map, click pans, never edits the File bản đồ.

test("minimap gate + click pan (ADR 0094)", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto("/");
  await expect(page.locator("[data-km-stage]")).toBeVisible();
  await page.waitForTimeout(600);
  // At Fit zoom the whole tree fits: minimap absent.
  await expect(page.locator("[data-km-minimap]")).toHaveCount(0);
  // Zoom in repeatedly until the tree exceeds the stage.
  const zoomIn = page.locator(".km-dock button", { hasText: "Phóng to" }).first();
  for (let i = 0; i < 12; i++) {
    if (await page.locator("[data-km-minimap]").count()) break;
    await zoomIn.click();
    await page.waitForTimeout(250);
  }
  const mm = page.locator("[data-km-minimap]");
  await expect(mm).toBeVisible();
  await expect(mm.locator("rect[data-topic-color]")).not.toHaveCount(0);
  const before = await page.evaluate(() => {
    const st = document.querySelector("[data-km-stage]") as HTMLElement;
    return { left: st.scrollLeft, top: st.scrollTop };
  });
  const box = await mm.locator("svg").boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.click(box!.x + box!.width * 0.85, box!.y + box!.height * 0.5);
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => {
    const st = document.querySelector("[data-km-stage]") as HTMLElement;
    return { left: st.scrollLeft, top: st.scrollTop };
  });
  expect(after.left).not.toBe(before.left);
});

test("minimap absent at <=480px (ADR 0094)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.waitForTimeout(600);
  await expect(page.locator("[data-km-minimap]")).toHaveCount(0);
});
