import { expect, test } from "@playwright/test";

// ADR 0067 (PO Fit Mode): fit must clear the measured dock; dock collapses
// to a pill keeping Undo/Redo; "Về gốc" centres root at current zoom.

async function lowestNodeClearOfDock(page: import("@playwright/test").Page) {
  const r = await page.evaluate(() => {
    const dock = document.querySelector(".km-dockw")!.getBoundingClientRect();
    const nodes = [...document.querySelectorAll(".km-node")].map((e) => e.getBoundingClientRect());
    const stage = document.querySelector("[data-km-stage]")!.getBoundingClientRect();
    const visible = nodes.filter((b) => b.bottom > stage.top && b.top < stage.bottom && b.right > stage.left && b.left < stage.right);
    return { dockTop: dock.top, maxBottom: Math.max(...visible.map((b) => b.bottom)) };
  });
  expect(r.maxBottom).toBeLessThanOrEqual(r.dockTop + 1);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      localStorage.setItem("kwanmind.easyRead", "on"); // ADR 0131: this spec asserts the ON layout
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
});

for (const vp of [{ width: 1200, height: 800 }, { width: 360, height: 740 }]) {
  test(`after Fit lowest node clears dock @${vp.width}px (ADR 0067)`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.goto("/");
    await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
    await expect(page.locator(".km-dock")).toBeVisible();
    await page.getByRole("button", { name: /Vừa khung/ }).first().click(); // ADR 0131 ON: Fit lives in the zoom seg (no .km-dock-fit class)
    await page.waitForTimeout(600);
    await lowestNodeClearOfDock(page);
  });
}

test("Audit B-mobile #5: 360px starts with the dock OPEN (one row, >=48px); collapse folds to the pill, tap expands", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  await page.setViewportSize({ width: 1000, height: 740 });
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(page.locator(".km-dock-narrow")).toBeVisible();
  for (const sel of [".km-dock-undo", ".km-dock-fit"]) {
    const box = await page.locator(`.km-dock-narrow ${sel}`).boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThanOrEqual(48);
    expect(box!.height).toBeGreaterThanOrEqual(48);
    await expect(page.locator(`.km-dock-narrow ${sel}`)).toBeVisible();
  }
  await page.getByRole("button", { name: /Ẩn thanh công cụ/ }).click();
  await expect(page.locator(".km-dock-collapsed")).toBeVisible();
  // Clean panels: hide = whole toolbar, only the reopen CTA remains.
  await expect(page.locator(".km-dock-collapsed .km-dock-undo")).toHaveCount(0);
  await expect(page.locator(".km-dock-collapsed .km-dock-redo")).toHaveCount(0);
  await expect(page.locator(".km-dock-collapsed .km-dock-fit")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Hiện thanh công cụ/ })).toBeVisible();
  await page.getByRole("button", { name: /Hiện thanh công cụ/ }).click();
  await expect(page.locator(".km-dock-narrow")).toBeVisible();
  // PO-M2: Về gốc lives in the Thu phóng popover, not the priority row.
  await expect(page.locator(".km-dock-narrow .km-dock-root")).toHaveCount(0);
  await page.locator(".km-dock-more > button").click();
  await expect(page.locator(".km-zoompop .km-dock-root-pop")).toBeVisible();
  await page.keyboard.press("Escape");
});

test("collapse dock hides whole toolbar, only reopen CTA remains, expand restores", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Ẩn thanh công cụ/ }).click();
  await expect(page.locator(".km-dock-collapsed")).toBeVisible();
  await expect(page.locator(".km-dock-collapsed .km-dock-undo")).toHaveCount(0);
  await expect(page.locator(".km-dock-collapsed .km-dock-redo")).toHaveCount(0);
  await expect(page.locator(".km-dock-collapsed .km-dock-fit")).toHaveCount(0);
  await page.getByRole("button", { name: /Hiện thanh công cụ/ }).click();
  await expect(page.getByRole("button", { name: /Vừa khung/ }).first()).toBeVisible(); // ADR 0131 ON seg
});

test("Về gốc centres root at current zoom; disabled with reason when centred (ADR 0067)", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto("/");
  await expect(page.locator(".km-dock")).toBeVisible();
  const root = page.locator(".km-node", { hasText: "Vietnam Through Its Three Regions" }).first();
  // Zoom in (deep-leaf work, as in PO screenshot): only then is root scroll-centrable.
  for (let i = 0; i < 11; i++) await page.locator(".km-dock button", { hasText: "Phóng to" }).first().click();
  await page.waitForTimeout(400);
  await page.locator(".km-dock-root").click();
  await page.waitForTimeout(900);
  const box = await root.boundingBox();
  const stage = await page.locator("[data-km-stage]").boundingBox();
  if (box && stage) {
    expect(Math.abs(box.x + box.width / 2 - (stage.x + stage.width / 2))).toBeLessThan(60);
    expect(Math.abs(box.y + box.height / 2 - (stage.y + stage.height / 2))).toBeLessThan(60);
  }
  await expect(page.locator(".km-dock-root")).toBeDisabled();
  await expect(page.locator(".km-dock-root")).toHaveAttribute("title", /đã ở giữa màn hình/);
});
