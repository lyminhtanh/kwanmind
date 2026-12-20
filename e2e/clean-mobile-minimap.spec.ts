import { expect, test } from "@playwright/test";

test("Clean mobile minimap never covers a topic at max zoom (corner placement, any zoom)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const steps = page.locator(".km-dock .km-zoomstep");
  for (let i = 0; i < 12; i++) await steps.last().click();
  await expect(page.locator(".km-canvas > div").first()).toHaveCSS("transform", "matrix(2, 0, 0, 2, 0, 0)");
  // Unlimited-canvas rule: at any zoom the minimap sits in a free corner and
  // never covers a visible topic (hidden only when no corner is free).
  const covered = await page.evaluate(() => {
    const card = document.querySelector("[data-km-minimap]");
    if (!card) return 0;
    const r = card.getBoundingClientRect();
    return [...document.querySelectorAll("[data-node-id]")]
      .filter((n) => getComputedStyle(n).visibility !== "hidden")
      .filter((n) => {
        const b = n.getBoundingClientRect();
        return b.width > 0 && b.x < r.right && b.right > r.left && b.y < r.bottom && b.bottom > r.top;
      }).length;
  });
  expect(covered).toBe(0);
});
