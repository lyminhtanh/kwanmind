import { expect, test } from "@playwright/test";

// ADR 0106 matrix: explicit Theme pins chrome; auto/unstated follows the
// selected preset's tone (and does not follow an OS flip).

async function openDisplay(page: import("@playwright/test").Page) {
  await page.addInitScript(() => localStorage.setItem("kwanmind.easyRead", "on"));
  await page.goto("/");
  await page.locator(".km-morebtn").click();
  if (!(await page.getByRole("menuitem", { name: "Hiển thị" }).isVisible().catch(() => false))) {
    await page.locator(".km-morebtn").click();
  }
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await expect(page.locator(".km-displaypop")).toBeVisible();
}

test("auto + dark preset: chrome goes dark immediately, Theme storage stays auto, System label names the preset side", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.theme", "auto");
    localStorage.setItem("kwanmind.canvasStyles.v1", JSON.stringify({ v: 1, selected: "bright-white", styles: [] }));
  });
  await openDisplay(page);
  await page.getByRole("button", { name: /Ngọc đậm \/ Deep teal/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const probe = await page.evaluate(() => ({
    stored: localStorage.getItem("kwanmind.theme"),
    headerBg: getComputedStyle(document.querySelector(".km-top")!).backgroundColor,
  }));
  expect(probe.stored).toBe("auto");
  expect(probe.headerBg).toBe("rgb(10, 10, 10)");
  await expect(page.locator(".km-displaypop").getByRole("button", { name: /theo Bảng phong cách — đang Tối/ })).toBeVisible();
  await expect(page.getByTestId("stylesheet-chrome-hint")).toHaveCount(0);
});

test("explicit light + dark preset: chrome stays light and the mismatch hint shows", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.theme", "light");
    localStorage.setItem("kwanmind.canvasStyles.v1", JSON.stringify({ v: 1, selected: "bright-white", styles: [] }));
  });
  await openDisplay(page);
  await page.getByRole("button", { name: /Ngọc đậm \/ Deep teal/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.getByTestId("stylesheet-chrome-hint")).toContainText("chỉ đổi nền Bản đồ");
  const probe = await page.evaluate(() => ({
    stored: localStorage.getItem("kwanmind.theme"),
    headerBg: getComputedStyle(document.querySelector(".km-top")!).backgroundColor,
  }));
  expect(probe.stored).toBe("light");
  expect(probe.headerBg).toBe("rgb(255, 255, 255)");
});

test("re-picking System re-enters preset-driven mode", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.theme", "light");
    localStorage.setItem("kwanmind.canvasStyles.v1", JSON.stringify({ v: 1, selected: "deep-teal", styles: [] }));
  });
  await openDisplay(page);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.locator(".km-displaypop").getByRole("button", { name: /Tự động/ }).first().click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByTestId("stylesheet-chrome-hint")).toHaveCount(0);
});
