import { expect, test } from "@playwright/test";

// QA D (2026-12-13, bổ sung gapfix2): Dàn ý quảng cáo "Enter/F2: edit · ↑↓: move"
// nhưng sau khi chọn dòng bằng chuột, ↓ không đổi hàng và Enter không mở sửa —
// handler chỉ nằm trên span của dòng, click chuột không đưa focus vào span một
// cách đáng tin cậy. Jump to Map thì về Bản đồ nhưng node đích không hiện
// selected rõ ràng. Hai test này dùng chuột thật (click, không .focus() tay)
// đúng như người dùng thật.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("kwanmind.easyRead", "on")); // ADR 0145: spec needs the outline/detail controls
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
    const hintIds = ["child", "auto", "topdown", "balanced", "radial", "free", "edit", "crosslink", "outline", "level", "lock", "longpress", "doubletap", "grip"];
    localStorage.setItem("kwanmind.hints.v1", JSON.stringify(Object.fromEntries(hintIds.map((id) => [id, { n: 99, off: true }]))));
  });
});

test("outline: mouse-click a row, then ArrowDown/ArrowUp move selection+focus and Enter opens edit", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await expect(page.locator(".km-ol")).toBeVisible();
  const rows = page.locator("[data-outline-row]");
  const firstId = await rows.first().getAttribute("data-outline-row");
  const secondId = await rows.nth(1).getAttribute("data-outline-row");
  // Real mouse click on the row text (no programmatic .focus()).
  await rows.first().click();
  await expect(page.locator(`.km-ol li[data-outline-id="${firstId}"]`)).toHaveAttribute("aria-current", "true");
  await expect(rows.first()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(rows.nth(1)).toBeFocused();
  await expect(page.locator(`.km-ol li[data-outline-id="${secondId}"]`)).toHaveAttribute("aria-current", "true");
  await expect(page.locator(".km-ol-selectedline")).toContainText(await rows.nth(1).innerText());
  await page.keyboard.press("ArrowUp");
  await expect(rows.first()).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator(".km-ol-edit")).toBeVisible();
  await page.keyboard.press("Escape");
});

test("outline: F2 opens edit on the mouse-selected row", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await expect(page.locator(".km-ol")).toBeVisible();
  const row = page.locator("[data-outline-row]").filter({ hasText: "Hà Nội" }).first();
  await row.click();
  await expect(row).toBeFocused();
  await page.keyboard.press("F2");
  await expect(page.locator(".km-ol-edit")).toBeVisible();
  await page.keyboard.press("Escape");
});

test("outline: clicking the row area outside the topic text also gives the row keyboard focus", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await expect(page.locator(".km-ol")).toBeVisible();
  const rows = page.locator("[data-outline-row]");
  const secondId = await rows.nth(1).getAttribute("data-outline-row");
  // Click the <li> row near its start (padding/branch area, not the topic text span):
  // the row becomes selected, and the keyboard must then act on it.
  const li = page.locator(`.km-ol li[data-outline-id="${await rows.first().getAttribute("data-outline-row")}"]`);
  await li.click({ position: { x: 4, y: 4 } });
  await page.keyboard.press("ArrowDown");
  await expect(page.locator(`.km-ol li[data-outline-id="${secondId}"]`)).toHaveAttribute("aria-current", "true");
  await page.keyboard.press("Enter");
  await expect(page.locator(".km-ol-edit")).toBeVisible();
  await page.keyboard.press("Escape");
});

test("outline: Jump to Map selects the target node visibly on the map", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await expect(page.locator(".km-ol")).toBeVisible();
  const row = page.locator("[data-outline-row]").filter({ hasText: "Vịnh Hạ Long" }).first();
  const targetId = await row.getAttribute("data-outline-row");
  await row.click();
  const jump = page.locator(`.km-ol li[data-outline-id="${targetId}"] .km-ol-actions button`).filter({ hasText: "Bản đồ" }).first();
  await jump.click();
  await expect(page.locator(".km-stage")).toBeVisible();
  const node = page.locator(`[data-node-id="${targetId}"]`);
  await expect(node).toHaveClass(/\bsel\b/);
  await expect(node).toBeInViewport();
});
