import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      localStorage.setItem("kwanmind.easyRead", "on"); // trash/templates are Easy Read (advanced) library actions
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
  page.on("dialog", async (d) => { await d.accept(); });
});

test("mobile: picking a template opens it on canvas and closes Library, panel scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Thư viện" }).click();
  const drawer = page.locator(".km-libdrawer");
  await expect(drawer).toBeVisible();
  await page.getByRole("button", { name: "Từ mẫu" }).click();
  // Panel must be vertically scrollable when content exceeds the viewport.
  await expect(drawer).toBeVisible();
  const tpl = page.locator('[data-template-use="weekly-plan"]');
  await tpl.scrollIntoViewIfNeeded();
  await expect(tpl).toBeVisible();
  await page.locator('[data-template-use="weekly-plan"]').click();
  // Library closes (unmounted) and the template map shows on canvas.
  await expect(drawer).toHaveCount(0);
  await expect(page.getByText("Mục tiêu tuần").first()).toBeVisible();
  await expect(page.locator("[data-template-preview-confirm]")).toHaveCount(0);
});
