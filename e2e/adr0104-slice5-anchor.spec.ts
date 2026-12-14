import { expect, test } from "@playwright/test";

// ADR 0104 lát 5: breadcrumb đường dẫn + minimap luôn hiển thị trên mobile.
// Ở 360px: chọn node sâu → breadcrumb hiện đủ đoạn Gốc→…→node chọn, bấm
// đoạn cấp trên pan/chọn đúng node đó; minimap thu nhỏ luôn thấy không cần
// hover, viewport rect nằm trong minimap; breadcrumb là nút thật focus được.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.recentChanges.seen.v1", JSON.stringify({ stamp: "1.4.1" }));
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      localStorage.setItem("kwanmind.easyRead", "on"); // ADR 0131: this spec asserts the ON layout
    const hintIds = ["child", "auto", "topdown", "balanced", "radial", "free", "edit", "crosslink", "outline", "level", "lock", "longpress", "doubletap", "grip"];
    localStorage.setItem("kwanmind.hints.v1", JSON.stringify(Object.fromEntries(hintIds.map((id) => [id, { n: 99, off: true }]))));
  });
});

async function openMapMobile(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.waitForLoadState("load").catch(() => undefined);
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  await page.setViewportSize({ width: 1000, height: 844 });
  await page.waitForTimeout(300);
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(page.locator("[data-km-stage]")).toBeVisible();
  await page.waitForTimeout(500);
}

async function zoomInMobile(page: import("@playwright/test").Page) {
  const dock = page.locator(".km-dock-narrow");
  await dock.locator(".km-dock-more > button").click();
  const pop = page.locator(".km-zoompop");
  await expect(pop).toBeVisible();
  const zoomIn = pop.getByRole("button", { name: "Phóng to" }).first();
  for (let i = 0; i < 30; i++) {
    if (await page.locator("[data-km-minimap]").count()) break;
    await zoomIn.click();
    await page.waitForTimeout(200);
  }
  await page.keyboard.press("Escape");
}

test("ADR 0104 slice 5: 360px breadcrumb path + always-visible shrunk minimap", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await openMapMobile(page);

  // Minimap always visible on mobile once zoomed past fit (no hover needed),
  // shrunk to the mobile box, viewport rect inside it.
  await zoomInMobile(page);
  const mm = page.locator("[data-km-minimap]");
  await expect(mm).toBeVisible();
  const mmBox = await mm.boundingBox();
  if (!mmBox) throw new Error("minimap missing");
  expect(mmBox.width).toBeLessThanOrEqual(130);
  expect(mmBox.x + mmBox.width).toBeLessThanOrEqual(360);
  const vp = await mm.locator(".km-minimap-viewport").boundingBox();
  if (!vp) throw new Error("minimap viewport rect missing");
  expect(vp.x).toBeGreaterThanOrEqual(mmBox.x - 1);
  expect(vp.y).toBeGreaterThanOrEqual(mmBox.y - 1);
  expect(vp.x + vp.width).toBeLessThanOrEqual(mmBox.x + mmBox.width + 1);
  expect(vp.y + vp.height).toBeLessThanOrEqual(mmBox.y + mmBox.height + 1);

  // Select a non-root node: breadcrumb shows path root -> ... -> selected,
  // last segment aria-current, earlier segments are real focusable buttons.
  await page.locator('[data-node-id="2"]').click();
  await page.waitForTimeout(300);
  const bar = page.locator('[data-testid="mobile-crumbbar"]');
  await expect(bar).toBeVisible();
  await expect(bar.locator(".km-mcrumb-seg")).toHaveCount(2);
  await expect(bar.locator("[aria-current='true']")).toHaveCount(1);
  const firstBtn = bar.locator('[data-testid="mobile-crumb"]').first();
  await expect(firstBtn).toBeVisible();
  await firstBtn.focus();
  await expect(firstBtn).toBeFocused();

  // Clicking the root segment selects/pans to root: breadcrumb collapses to 1.
  await firstBtn.click();
  await page.waitForTimeout(400);
  await expect(bar.locator(".km-mcrumb-seg")).toHaveCount(1);
});

test("ADR 0104 slice 5: breadcrumb hidden on desktop width", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.goto("/");
  await page.waitForLoadState("load").catch(() => undefined);
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  await expect(page.locator("[data-km-stage]")).toBeVisible();
  await page.locator('[data-node-id="2"]').click();
  await page.waitForTimeout(300);
  await expect(page.locator('[data-testid="mobile-crumbbar"]')).toBeHidden();
});
