import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("kwanmind.easyRead", "on")); // ADR 0145: spec needs the outline/detail controls
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
});

test("ADR 0056: outline ↑/↓ buttons reorder without dragging, announce position, undo restores", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  const rows = page.locator(".km-ol li[data-outline-id]");
  await expect(rows.first()).toBeVisible();
  // Select the first non-root row by clicking its text.
  const firstTopic = rows.nth(1).locator(".ot").first();
  await firstTopic.click();
  const down = page.getByRole("button", { name: "Chuyển xuống" });
  await expect(down).toBeVisible();
  const box = await down.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.height).toBeGreaterThanOrEqual(48);
  expect(box!.width).toBeGreaterThanOrEqual(48);
  const grip = page.locator(".km-ol .km-ol-grip").first();
  const gbox = await grip.boundingBox();
  expect(gbox).not.toBeNull();
  expect(gbox!.height).toBeGreaterThanOrEqual(48);
  expect(gbox!.width).toBeGreaterThanOrEqual(48);
  const beforeText = await rows.nth(1).locator(".ot").first().innerText();
  await down.click();
  await expect(page.locator(".km-moveundo")).toContainText("Đã chuyển tới vị trí 2");
  await page.locator(".km-moveundo").getByRole("button", { name: "Hoàn tác" }).click();
  await expect(rows.nth(1).locator(".ot").first()).toContainText(beforeText);
});
