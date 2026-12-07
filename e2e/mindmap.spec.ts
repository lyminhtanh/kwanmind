import { statSync } from "node:fs";
import { expect, test } from "@playwright/test";

test("loads the sample map and adds a child topic", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".km-mapname")).toContainText("Next Token Prediction");
  // The bundled sample lesson map renders with its root topic.
  await expect(page.locator('[data-node-id="1"]')).toContainText("Next Token Prediction");
  await expect(page.locator('[data-node-id="1"]')).toContainText("Dự đoán token kế tiếp");

  await page.getByRole("button", { name: "＋ Chủ đề con" }).click();
  // A new topic appears in edit mode, ready for text.
  const editor = page.locator(".km-node .edit");
  await expect(editor).toBeVisible();
  await editor.fill("Chủ đề mới trong test");
  await editor.press("Escape");
  await expect(page.locator(".km-node").filter({ hasText: "Chủ đề mới trong test" })).toBeVisible();
});

test("switches to the outline view", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý" }).click();
  await expect(page.locator(".km-ol")).toContainText("Next Token Prediction");
  await expect(page.locator(".km-ol")).toContainText("Tokenizer");
});

test("side panel is off by default and toggles open", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".km-rail")).toBeHidden();
  await page.getByRole("button", { name: "Ngăn chi tiết" }).click();
  await expect(page.locator(".km-rail")).toBeVisible();
});

test("theme switch sets data-theme through the theme module", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Hiển thị" }).click();
  await page.getByRole("button", { name: "Tối" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Sáng" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("dragging a topic up reorders it among its siblings in auto layout", async ({ page }) => {
  await page.goto("/");
  const training = page.locator(".km-node").filter({ hasText: "Training" });
  const tokens = page.locator(".km-node").filter({ hasText: "Tokens" });
  await expect(training).toBeVisible();
  const from = await training.boundingBox();
  const above = await tokens.boundingBox();
  if (!from || !above) throw new Error("node boxes missing");
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(above.x + above.width / 2, above.y - 25, { steps: 12 });
  await page.mouse.up();
  await page.getByRole("button", { name: "Dàn ý" }).click();
  await expect
    .poll(async () => {
      const text = (await page.locator(".km-ol").textContent()) ?? "";
      return text.indexOf("Training") < text.indexOf("Tokens");
    })
    .toBe(true);
});

test("exports the visible map as a PNG download", async ({ page }) => {
  await page.goto("/");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Xuất PNG" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.png$/);
  const path = await download.path();
  expect(path).toBeTruthy();
  expect(statSync(path as string).size).toBeGreaterThan(5000);
});

test("library: create a map, then switch back to the sample", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Thư viện" }).click();
  await page.getByRole("button", { name: "＋ Bản đồ mới" }).click();
  await expect(page.locator('[data-node-id="1"]')).toContainText("Ý mới");
  await expect(page.locator(".km-outline-item").filter({ hasText: "Bản đồ mới" })).toBeVisible();
  await page
    .locator(".km-outline-item")
    .filter({ hasText: "Next Token Prediction" })
    .getByRole("button", { name: "Mở" })
    .click();
  await expect(page.locator('[data-node-id="1"]')).toContainText("Next Token Prediction");
});

test("display popover groups theme, canvas style, layout and language", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Hiển thị" }).click();
  await expect(page.getByRole("group", { name: "Stage style" })).toBeVisible();
  await page.getByRole("button", { name: "Sky" }).click();
  await expect(page.locator(".km-stage")).toHaveAttribute("data-s", "sky");
  await page.getByRole("button", { name: "Free-form" }).click();
  await expect(page.getByRole("button", { name: "Free-form" })).toHaveClass(/on/);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("group", { name: "Stage style" })).toBeHidden();
});

test("focus mode hides chrome and exits on Escape", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Chế độ tập trung" }).click();
  await expect(page.locator(".km-top")).toBeHidden();
  await expect(page.getByRole("button", { name: "＋ Chủ đề con" })).toBeHidden();
  await expect(page.locator('[data-node-id="1"]')).toBeVisible();
  await expect(page.getByRole("button", { name: "Thoát chế độ tập trung" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".km-top")).toBeVisible();
  await expect(page.getByRole("button", { name: "＋ Chủ đề con" })).toBeVisible();
});
