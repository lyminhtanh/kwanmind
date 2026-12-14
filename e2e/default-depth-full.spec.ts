import { expect, test } from "@playwright/test";

// Shown-depth default (fix/default-depth-full): a fresh user opens the sample
// Bản đồ at Đầy đủ (level 3) so every Chủ đề is visible — including on a
// narrow/mobile viewport, which previously defaulted to Chi tiết (level 2)
// and hid the 18 level-3 leaves. A stored choice is kept across reloads.
// Sample map: 28 topics (1 root + 3 regions + 6 provinces + 18 leaves).

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      localStorage.setItem("kwanmind.easyRead", "on"); // ADR 0131: this spec asserts the ON layout
    const hintIds = ["child", "auto", "topdown", "balanced", "radial", "free", "edit", "crosslink", "outline", "level", "lock", "longpress", "doubletap", "grip"];
    localStorage.setItem("kwanmind.hints.v1", JSON.stringify(Object.fromEntries(hintIds.map((id) => [id, { n: 99, off: true }]))));
  });
});

test("fresh mobile context: sample Bản đồ opens at Full — all 28 topics visible", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator('[data-node-id="1"]')).toBeVisible();
  await expect(page.locator(".km-node")).toHaveCount(28);
  // At ≤480px the Chi tiết tối đa segment lives in the zoom popover (ADR 0123):
  // the inline dock segment unmounts once useViewport syncs narrow480, so
  // asserting it inline races that sync (element-not-found flake on CI).
  // Open the popover first, then check Đầy đủ is the pressed segment.
  await page.locator(".km-dock-more > button").click();
  const pop = page.locator(".km-zoompop");
  await expect(pop).toBeVisible();
  const seg = pop.locator(".km-seg[aria-label='Chi tiết tối đa']");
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
