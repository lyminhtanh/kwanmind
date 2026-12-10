import { expect, test } from "@playwright/test";

// ADR 0056/0057: wide-desktop text labels, Trình bày/Bố cục/Zoom on the surface, truthful hints.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
});

test("wide desktop: Trình bày + Bố cục text buttons on header, Zoom in dock with %, secondary labels visible ≥1100 container", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await expect(page.locator("header .km-presentbtn")).toBeVisible();
  await expect(page.locator("header .km-presentbtn")).toHaveText("Trình bày");
  await expect(page.locator("header").getByRole("button", { name: "Bố cục" })).toBeVisible();
  await expect(page.locator(".km-cloudbtn .km-easy-label")).toBeVisible();
  // Zoom −/+/percent in the main dock, no dock ⋯ zoom popover trigger.
  await expect(page.locator(".km-dock .km-scaleval")).toContainText("%");
  await expect(page.locator(".km-dock-more")).toHaveCount(0);
  // Bố cục menu opens and choosing a layout closes it.
  await page.locator("header").getByRole("button", { name: "Bố cục" }).click();
  await page.getByRole("menuitemradio", { name: /từ trên xuống/ }).click();
  await expect(page.getByRole("menuitemradio", { name: /từ trên xuống/ })).toHaveCount(0);
  // Trình bày is gone from ⋯ and Bố cục is gone from Hiển thị on desktop.
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await expect(page.getByRole("menuitem", { name: "Trình bày" })).toHaveCount(0);
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await expect(page.locator(".km-displaypop")).toContainText("Gam màu");
  await expect(page.locator(".km-displaypop")).not.toContainText("Top-down");
  await page.keyboard.press("Escape");
});

test("1000px: primary labels visible, secondary (rail/guide) hidden, text buttons remain", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.goto("/");
  await expect(page.locator(".km-cloudbtn .km-easy-label")).toBeVisible();
  await expect(page.locator(".km-lockbtn .km-easy-label")).toBeVisible();
  await expect(page.locator(".km-focusbtn .km-easy-label")).toBeVisible();
  await expect(page.locator(".km-railbtn .km-easy-label")).toBeHidden();
  await expect(page.locator(".km-guidebtn .km-easy-label")).toBeHidden();
  await expect(page.locator("header .km-presentbtn")).toBeVisible();
});

test("900px: primary labels + Zoom/Bố cục in desktop positions, header does not overflow", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 800 });
  await page.goto("/");
  await expect(page.locator(".km-cloudbtn .km-easy-label")).toBeVisible();
  await expect(page.locator("header").getByRole("button", { name: "Bố cục" })).toBeVisible();
  await expect(page.locator(".km-dock .km-scaleval")).toContainText("%");
  await expect(page.locator(".km-dock-more")).toHaveCount(0);
  const overflow = await page.locator("header.km-top").evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("welcome line tells the truth about double-click (ADR 0057)", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.evaluate(() => localStorage.removeItem("kwanmind.welcome.v1"));
  await page.reload();
  const welcome = page.locator(".km-welcome");
  await expect(welcome).toBeVisible();
  await expect(welcome).toContainText("Nhấp đúp vào chữ để sửa");
  await expect(welcome).toContainText("Nhấp đúp chỗ trống để thêm ý");
  await expect(welcome).not.toContainText("Bấm vào ô chữ để sửa");
});
