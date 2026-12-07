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
  await page.getByRole("button", { name: "Thêm" }).click();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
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
  await page.getByRole("button", { name: "Thêm" }).click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("menuitem", { name: "Xuất PNG" }).click(),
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
  await page.getByRole("button", { name: "Thêm" }).click();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await expect(page.getByRole("group", { name: "Stage style" })).toBeVisible();
  await page.getByRole("button", { name: "Sky" }).click();
  await expect(page.locator(".km-stage")).toHaveAttribute("data-s", "sky");
  await page.getByRole("button", { name: "Free-form" }).click();
  await expect(page.getByRole("button", { name: "Free-form" })).toHaveClass(/on/);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("group", { name: "Stage style" })).toBeHidden();
  await page.getByRole("button", { name: "Thêm" }).click();
  await page.getByRole("menuitem", { name: "File bản đồ" }).click();
  await expect(page.locator("#km-io textarea")).toBeVisible();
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

test("no permanent hints or shortcuts table on the main screen", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".km-keys")).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText("Xem bảng phím tắt bên dưới");
  await page.getByRole("button", { name: "Dàn ý" }).click();
  await expect(page.locator("body")).not.toContainText("Tick checkbox để cập nhật bản đồ.");
});

test("help opens from the ⋯ menu and from the ? key", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Thêm" }).click();
  await page.getByRole("menuitem", { name: "Trợ giúp" }).click();
  const dialog = page.getByRole("dialog", { name: "Trợ giúp" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Phím tắt và cử chỉ");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await page.keyboard.press("?");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("smart hint shows at most one and is remembered after dismiss", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Thư viện" }).click();
  await page.getByRole("button", { name: "＋ Bản đồ mới" }).click();
  const chip = page.locator(".km-smartchip");
  await expect(chip).toHaveCount(1);
  await expect(chip).toContainText("Nhấp đúp vùng trống để thêm Chủ đề con.");
  await page.getByRole("button", { name: "Tắt gợi ý này" }).click();
  await expect(chip).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".km-smartchip")).toHaveCount(0);
});

test("? types into the editor while editing instead of opening help", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="2"]').dblclick();
  const editor = page.locator(".km-node .edit");
  await expect(editor).toBeVisible();
  await editor.fill("");
  await editor.pressSequentially("?");
  await expect(editor).toHaveValue("?");
  await expect(page.getByRole("dialog", { name: "Trợ giúp" })).toHaveCount(0);
});

test("floating toolbar: root has only the child action; regular topic has no dead buttons", async ({ page }) => {
  await page.goto("/");
  const bar = page.locator(".km-floatbar");
  await expect(bar).toBeVisible();
  await expect(bar.getByRole("button")).toHaveCount(1);
  await expect(bar.getByRole("button", { name: "＋ Chủ đề con" })).toBeVisible();
  await page.locator('[data-node-id="2"]').click();
  await expect(bar.getByRole("button")).toHaveCount(5);
  await expect(bar.locator("button:disabled")).toHaveCount(0);
  await bar.getByRole("button", { name: "Thêm" }).click();
  await expect(page.getByRole("menuitem", { name: "▣ Chọn nhiều" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "↔ Cross-link" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Mở Ngăn chi tiết" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Xóa" })).toBeVisible();
});

test("Gọn hides the second-language line except on the selected topic; nodes carry a full-text tooltip", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('[data-node-id="3"] small')).toBeVisible();
  await page.getByRole("button", { name: "Gọn", exact: true }).click();
  await expect(page.locator('[data-node-id="1"] small')).toBeVisible();
  await page.locator('[data-node-id="2"]').click();
  await expect(page.locator('[data-node-id="2"] small')).toBeVisible();
  await expect(page.locator('[data-node-id="3"] small')).toHaveCount(0);
  await page.getByRole("button", { name: "Chi tiết", exact: true }).click();
  await expect(page.locator('[data-node-id="3"] small')).toBeVisible();
  await page.getByRole("button", { name: "Đầy đủ", exact: true }).click();
  const long = page.locator(".km-node").filter({ hasText: "Thường có hàng chục nghìn mục" }).first();
  await expect(long).toHaveAttribute("title", "Often tens of thousands of entries");
});

test("floating toolbar hides in outline, while editing, and in focus mode", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".km-floatbar")).toBeVisible();
  await page.getByRole("button", { name: "Dàn ý" }).click();
  await expect(page.locator(".km-floatbar")).toHaveCount(0);
  await page.getByRole("button", { name: "Bản đồ" }).click();
  await expect(page.locator(".km-floatbar")).toBeVisible();
  await page.locator('[data-node-id="2"]').dblclick();
  await expect(page.locator(".km-node .edit")).toBeVisible();
  await expect(page.locator(".km-floatbar")).toHaveCount(0);
  await page.locator(".km-node .edit").press("Escape");
  await expect(page.locator(".km-floatbar")).toBeVisible();
  await page.getByRole("button", { name: "Chế độ tập trung" }).click();
  await expect(page.locator(".km-floatbar")).toHaveCount(0);
});
