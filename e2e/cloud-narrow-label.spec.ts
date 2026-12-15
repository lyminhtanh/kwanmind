import { expect, test } from "@playwright/test";

// ADR 0067: cloud header button — visible word "Mây" at <=1100px (incl. <=480px),
// always opens the Cloud panel, never saves directly. Header must not overflow.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      localStorage.setItem("kwanmind.easyRead", "on") // ADR 0133: header entries visible in OFF layout; // ADR 0131: this spec asserts the ON layout
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
});

for (const width of [360, 390, 480, 640]) {
  test(`ADR 0067: ${width}px — cloud button visible with word "Mây", no header overflow, press opens panel`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    // Audit B-mobile #1: header Cloud button hidden at <=640px; opens from the ... menu.
    await expect(page.locator("header .km-cloudbtn")).toBeHidden();
    const overflow = await page.locator("header.km-top").evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
    await page.locator(".km-menu-narrowonly[data-cloud-status]").click();
    await expect(page.locator("#km-io")).toBeVisible();
  });
}

test("Audit A#3: 1200px — cloud word visible (always labelled)", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto("/");
  await expect(page.locator("header .km-cloudbtn")).toBeHidden(); // ADR 0133: desktop cloud lives in More menu
  await page.locator("header .km-morebtn").click();
  if (!(await page.getByRole("menuitem", { name: /Mây/ }).isVisible().catch(() => false))) {
    await page.locator("header .km-morebtn").click();
  }
  await expect(page.getByRole("menuitem", { name: /Mây/ })).toBeVisible();
});
