import { expect, test } from "@playwright/test";

// ADR 0077/0086: theme picker on the header; read-aloud entry in the ⋯ menu.
test("header gam màu button opens a picker menu instead of cycling", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Đã hiểu" }).click().catch(() => {});
  const btn = page.locator("header").getByTestId("theme-quick-toggle");
  await expect(btn).toBeVisible();
  await expect(btn).toHaveAttribute("aria-label", /Gam màu/);
  const before = await btn.getAttribute("aria-label");
  await btn.click();
  // Menu opens; the theme itself has not changed yet.
  await expect(page.getByRole("menu", { name: "Chọn gam màu" })).toBeVisible();
  await expect(btn).toHaveAttribute("aria-label", before ?? "");
  await expect(page.getByTestId("theme-pick-auto")).toBeVisible();
  await expect(page.getByTestId("theme-pick-light")).toBeVisible();
  await expect(page.getByTestId("theme-pick-dark")).toBeVisible();
  await expect(page.getByTestId("theme-pick-contrast")).toHaveCount(0);
  // Picking a mode applies it and closes the menu.
  await page.getByTestId("theme-pick-dark").click();
  await expect(page.getByRole("menu", { name: "Chọn gam màu" })).toBeHidden();
  await expect(btn).toHaveAttribute("aria-label", /Gam màu: Tối/);
  // Reopening marks the current mode.
  await btn.click();
  await expect(page.getByTestId("theme-pick-dark")).toHaveAttribute("aria-checked", "true");
  await expect(page.getByTestId("theme-pick-light")).toHaveAttribute("aria-checked", "false");
});

test("⋯ menu carries a direct read-aloud entry", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await expect(page.getByTestId("more-read-aloud")).toContainText("Đọc to Chủ đề đang chọn");
  // EU v4 round 7: row shows its on/off state like the side-panel row above it.
  await expect(page.getByTestId("more-read-aloud")).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByTestId("more-read-aloud")).toContainText("Tắt");
});
