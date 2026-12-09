import { expect, test } from "@playwright/test";

test("right-click a canvas node opens the shared floatbar command list at the cursor, Esc closes and refocuses the node", async ({ page }) => {
  await page.goto("/");
  const node = page.locator('[data-node-id="2"]');
  await expect(node).toBeVisible();
  await node.evaluate((el) => el.scrollIntoView({ block: "center", inline: "center" }));
  await node.click({ button: "right" });
  const menu = page.locator("[data-ctxmenu]");
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: "Chủ đề con" })).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: /Xóa/ })).toBeVisible();
  const box = await menu.boundingBox();
  const viewport = page.viewportSize()!;
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);
  expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(node).toBeFocused();
});

test("right-click on empty canvas opens no context menu", async ({ page }) => {
  await page.goto("/");
  await page.locator(".km-canvas").click({ button: "right", position: { x: 5, y: 5 } });
  await expect(page.locator("[data-ctxmenu]")).toBeHidden();
});

test("Shift+F10 on the selected node opens the menu with the first item focused", async ({ page }) => {
  await page.goto("/");
  const node = page.locator('[data-node-id="2"]');
  await node.click();
  await page.keyboard.press("Shift+F10");
  const menu = page.locator("[data-ctxmenu]");
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("menuitem").first()).toBeFocused();
});

test("right-click a Library row opens its existing ⋯ menu without switching the map", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Thư viện" }).click();
  const row = page.locator(".km-libentry").first();
  await expect(row).toBeVisible();
  const activeName = await page.locator(".km-mapname").first().textContent();
  await row.click({ button: "right" });
  await expect(page.getByRole("menuitem", { name: "Đổi tên" })).toBeVisible();
  await expect(page.locator(".km-mapname").first()).toContainText(activeName!);
});
