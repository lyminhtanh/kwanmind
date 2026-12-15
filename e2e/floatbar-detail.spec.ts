import { devices, expect, test } from "@playwright/test";

// Floatbar detail entry (cleanmode-final3 reaudit): detail panel was 3 steps
// away on mobile (tap node -> floatbar ⋯ -> "Mở Ngăn chi tiết"). A labelled
// "Chi tiết" button now sits directly in the selected-topic floatbar, next to
// the Sửa (km-float-edit) button, in all modes/widths. Single-tap = select
// stays locked; this entry only adds discoverability.

const SHOTS = process.env.FLOAT_DETAIL_SHOTS || null;

async function seed(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.recentChanges.seen.v1", JSON.stringify({ stamp: "1.4.1" }));
    localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
    localStorage.setItem("kwanmind.onboarding.v1", '{"v": 1, "state": {"v": 1, "step": "done", "completed": ["theme", "stylesheet", "sample", "firstMap"], "skipped": [], "themeChoice": null, "stylesheetChoice": null, "sampleViewed": true, "sampleDismissed": false, "firstMapStarted": true, "history": [], "error": null, "collapsed": false, "lang": "vi"}}');
    localStorage.removeItem("kwanmind.easyRead");
  });
}

async function assertNoOverlap(page: import("@playwright/test").Page) {
  const overlaps = await page.evaluate(() => {
    const btns = [...document.querySelectorAll(".km-floatbar > button, .km-floatbar .km-popwrap > button")].filter((b) => (b as HTMLElement).offsetParent !== null);
    const bad: string[] = [];
    for (let i = 0; i < btns.length; i++) {
      for (let j = i + 1; j < btns.length; j++) {
        const a = btns[i].getBoundingClientRect(), b = btns[j].getBoundingClientRect();
        if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) bad.push(`${btns[i].className} x ${btns[j].className}`);
      }
    }
    return bad;
  });
  expect(overlaps).toEqual([]);
}

test("mobile coarse: floatbar Chi tiết button opens sheet in viewport", async ({ browser }) => {
  const ctx = await browser.newContext({ ...devices["Pixel 7"], locale: "vi-VN" });
  const page = await ctx.newPage();
  await seed(page);
  await page.goto("/");
  await expect.poll(() => page.evaluate(() => window.matchMedia("(pointer: coarse)").matches)).toBe(true);
  await page.locator(".km-node").first().waitFor({ timeout: 15000 });
  await page.waitForTimeout(1500);
  // Tap a non-root node to select it; single-tap must only select (locked).
  const node = page.locator(".km-node").nth(1);
  await node.tap();
  const detail = page.locator(".km-floatbar .km-float-detail");
  await expect(detail).toBeVisible({ timeout: 8000 });
  await expect(detail).toHaveAttribute("aria-label", "Mở Ngăn chi tiết");
  await expect(detail.getByText("Chi tiết")).toBeVisible();
  const box = await detail.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
  expect(box!.width).toBeGreaterThanOrEqual(44);
  await assertNoOverlap(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/mobile-floatbar-detail.png` });
  await detail.tap();
  const rail = page.locator(".km-rail");
  await expect(rail).toBeVisible({ timeout: 8000 });
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/mobile-rail-open.png` });
  // Rail animates in (transform); poll until a shown rail's settled rect is in-viewport.
  await expect.poll(async () => {
    return page.evaluate(() => [...document.querySelectorAll(".km-rail")].some((el) => {
      const b = el.getBoundingClientRect();
      return b.width > 0 && b.x >= 0 && b.y >= 0 && b.x + b.width <= innerWidth + 1 && b.y + b.height <= innerHeight + 1;
    }));
  }, { timeout: 8000 }).toBe(true);
  const rect = await page.evaluate(() => {
    const el = [...document.querySelectorAll(".km-rail")].find((n) => { const b = n.getBoundingClientRect(); return b.width > 0 && b.x >= 0 && b.x + b.width <= innerWidth + 1; });
    if (!el) return { x: -1, y: -1, w: 0, h: 0 };
    const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height };
  });
  expect(rect.x).toBeGreaterThanOrEqual(0);
  expect(rect.y).toBeGreaterThanOrEqual(0);
  expect(rect.x + rect.w).toBeLessThanOrEqual(413);
  expect(rect.y + rect.h).toBeLessThanOrEqual(916);
  await ctx.close();
});

test("desktop 1440: floatbar Chi tiết button opens rail", async ({ page }) => {
  await seed(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.locator(".km-node").nth(1).waitFor({ timeout: 15000 });
  await page.locator(".km-node").nth(1).click();
  const detail = page.locator(".km-floatbar .km-float-detail");
  await expect(detail).toBeVisible({ timeout: 8000 });
  await expect(detail.getByText("Chi tiết")).toBeVisible();
  const box = await detail.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
  await assertNoOverlap(page);
  await page.waitForTimeout(700);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/desktop-floatbar-detail.png` });
  await detail.click();
  await expect(page.locator(".km-rail")).toBeVisible({ timeout: 8000 });
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/desktop-rail-open.png` });
});
