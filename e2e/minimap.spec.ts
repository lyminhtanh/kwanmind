import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
    const hintIds = ["child", "auto", "topdown", "balanced", "radial", "free", "edit", "crosslink", "outline", "level", "lock", "longpress", "doubletap", "grip"];
    localStorage.setItem("kwanmind.hints.v1", JSON.stringify(Object.fromEntries(hintIds.map((id) => [id, { n: 99, off: true }]))));
  });
});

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
  for (let i = 0; i < 30; i++) {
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
  // Dispatch on the svg itself: the hint chip can cover the click point.
  await page.evaluate((a) => {
    const svg = document.querySelector("[data-km-minimap] svg") as unknown as HTMLElement;
    svg.setPointerCapture = () => {};
    svg.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: a.x, clientY: a.y, pointerId: 9 }));
  }, { x: box!.x + box!.width * 0.85, y: box!.y + box!.height * 0.85 });
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => {
    const st = document.querySelector("[data-km-stage]") as HTMLElement;
    return { left: st.scrollLeft, top: st.scrollTop };
  });
  // ADR 0103 tree overflows vertically first: pan may move top instead of left.
  expect(after.left !== before.left || after.top !== before.top).toBe(true);
});

// ADR 0094 gate clauses not covered above: shouldShowMinimap returns false
// while editing a node and while presenting, and true again on exit.
async function zoomUntilMinimap(page: import("@playwright/test").Page) {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto("/");
  await expect(page.locator("[data-km-stage]")).toBeVisible();
  await page.waitForTimeout(600);
  const zoomIn = page.locator(".km-dock button", { hasText: "Phóng to" }).first();
  for (let i = 0; i < 30; i++) {
    if (await page.locator("[data-km-minimap]").count()) break;
    await zoomIn.click();
    await page.waitForTimeout(250);
  }
  await expect(page.locator("[data-km-minimap]")).toBeVisible();
  // Zoom well past the gate threshold so the restored zoom after
  // presentation reliably re-satisfies shouldShowMinimap on any font metrics.
  for (let i = 0; i < 6; i++) { await zoomIn.click(); await page.waitForTimeout(150); }
}

test("minimap hidden while editing a node, back after edit ends (ADR 0094)", async ({ page }) => {
  await zoomUntilMinimap(page);
  await page.locator('[data-node-id="2"]').dblclick();
  await expect(page.locator('[data-node-id="2"] textarea.edit')).toBeVisible();
  await expect(page.locator("[data-km-minimap]")).toHaveCount(0);
  await page.keyboard.press("Control+Enter"); // plain Enter would start a sibling edit
  await expect(page.locator('[data-node-id="2"] textarea.edit')).toHaveCount(0);
  await expect(page.locator("[data-km-minimap]")).toBeVisible();
});

test("minimap hidden while presenting, back after exit (ADR 0094)", async ({ page }) => {
  await zoomUntilMinimap(page);
  await page.locator("header").getByRole("button", { name: "Trình bày", exact: true }).click();
  await expect(page.locator(".km-present-bar")).toBeVisible();
  await expect(page.locator("[data-km-minimap]")).toHaveCount(0);
  // First Esc may only leave fullscreen; press until presentation actually exits.
  for (let i = 0; i < 3; i++) {
    if ((await page.locator(".km-present-bar").count()) === 0) break;
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);
  }
  await expect(page.locator(".km-present-bar")).toHaveCount(0);
  await expect(page.locator("[data-km-minimap]")).toBeVisible({ timeout: 15000 });
});

test("minimap absent at <=480px (ADR 0094)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.waitForTimeout(600);
  await expect(page.locator("[data-km-minimap]")).toHaveCount(0);
});
