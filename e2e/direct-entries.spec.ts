import { expect, test } from "@playwright/test";

// ADR 0077: theme quick-toggle on the header; read-aloud entry in the ⋯ menu.
test("header theme quick-toggle cycles gam màu", async ({ page }) => {
  await page.goto("/");
  const btn = page.locator("header").getByTestId("theme-quick-toggle");
  await expect(btn).toBeVisible();
  await expect(btn).toHaveAttribute("aria-label", /Gam màu/);
  const before = await btn.getAttribute("aria-label");
  await btn.click();
  await expect(btn).not.toHaveAttribute("aria-label", before ?? "");
});

test("⋯ menu carries a direct read-aloud entry", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await expect(page.getByTestId("more-read-aloud")).toContainText("Đọc to Chủ đề đang chọn");
});
