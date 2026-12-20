import { expect, test } from "@playwright/test";

test("Clean mobile hides the minimap at maximum zoom and restores it below max", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const steps = page.locator(".km-dock .km-zoomstep");
  const minimap = page.locator("[data-km-minimap]");
  for (let i = 0; i < 12; i++) await steps.last().click();
  await expect(page.locator(".km-canvas > div").first()).toHaveCSS("transform", "matrix(2, 0, 0, 2, 0, 0)");
  await expect(minimap).toHaveCount(0);
  await steps.first().click();
  await expect(minimap).toBeVisible();
});
