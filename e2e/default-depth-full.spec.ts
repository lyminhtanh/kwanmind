import { expect, test } from "@playwright/test";

// Shown-depth default (fix/default-depth-full): a fresh user opens the sample
// Bản đồ at Đầy đủ (level 3) so every Chủ đề is visible — including on a
// narrow/mobile viewport, which previously defaulted to Chi tiết (level 2)
// and hid the 18 level-3 leaves. A stored choice is kept across reloads.
// Sample map: 28 topics (1 root + 3 regions + 6 provinces + 18 leaves).

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
    const hintIds = ["child", "auto", "topdown", "balanced", "radial", "free", "edit", "crosslink", "outline", "level", "lock", "longpress", "doubletap", "grip"];
    localStorage.setItem("kwanmind.hints.v1", JSON.stringify(Object.fromEntries(hintIds.map((id) => [id, { n: 99, off: true }]))));
  });
});

test("fresh mobile context: sample Bản đồ opens at Full — all 28 topics visible", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator('[data-node-id="1"]')).toBeVisible();
  await expect(page.locator(".km-node")).toHaveCount(28);
  // The Đầy đủ dock segment is the pressed one.
  const seg = page.locator('.km-seg[aria-label="Chi tiết tối đa"]');
  await expect(seg.getByRole("button", { name: "Đầy đủ" })).toHaveAttribute("aria-pressed", "true");
});

test("a stored shown-depth choice is kept after reload, not overwritten by the Full default", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem("kwanmind.maxLevel.v1", "1"));
  await page.goto("/");
  await expect(page.locator('[data-node-id="1"]')).toBeVisible();
  // Gọn (level 1): root + 3 regions (levels are 0-based in parsed state).
  await expect(page.locator(".km-node")).toHaveCount(4);
  await page.reload();
  await expect(page.locator('[data-node-id="1"]')).toBeVisible();
  await expect(page.locator(".km-node")).toHaveCount(4);
});

test("choosing Gọn in the dock persists across reload", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await expect(page.locator(".km-node")).toHaveCount(28);
  await page.locator('.km-seg[aria-label="Chi tiết tối đa"]').getByRole("button", { name: "Gọn" }).click();
  await expect(page.locator(".km-node")).toHaveCount(4);
  await page.reload();
  await expect(page.locator('[data-node-id="1"]')).toBeVisible();
  await expect(page.locator(".km-node")).toHaveCount(4);
});
