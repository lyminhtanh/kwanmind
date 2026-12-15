import { expect, test } from "@playwright/test";
// Cleanfix C item 4: a Find/Replace jump opens NO detail sheet (ADR 0146).
test("cleanfix-c: find Next jump selects topic without opening Ngăn chi tiết", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="2"]').click();
  await page.keyboard.press("Control+k");
  const palette = page.getByRole("dialog", { name: "Tìm lệnh" });
  await palette.getByRole("textbox", { name: "Tìm lệnh" }).fill("tim va thay the");
  await page.keyboard.press("Enter");
  const panel = page.getByRole("dialog", { name: "Tìm và thay thế…" });
  await expect(panel).toBeVisible();
  await panel.getByRole("textbox", { name: "Tìm" }).fill("the");
  await expect(panel).toContainText("Khớp 1/3");
  await panel.getByRole("button", { name: "Tiếp theo" }).click();
  await expect(panel).toContainText("Khớp 2/3");
  await expect(page.locator('[data-node-id="11"]')).toHaveClass(/sel/);
  await expect(page.locator(".km-rail")).toBeHidden();
});
