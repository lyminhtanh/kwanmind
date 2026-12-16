import { devices, expect, test } from "@playwright/test";

// tapfix 2026-12-16: (1) coarse double-tap opens modal and it STAYS,
// (2) overview-zoom single tap = pick only, no zoom change,
// (3) floatbar bottom stays above the dock at phone widths.

async function seed(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.easyRead", "on");
    localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
    sessionStorage.setItem("seeded-welcome-seen", "1");
    const ids = ["child","auto","topdown","balanced","radial","free","edit","crosslink","outline","level","lock","longpress","doubletap","grip"];
    localStorage.setItem("kwanmind.hints.v1", JSON.stringify(Object.fromEntries(ids.map((id) => [id, { n: 99, off: true }]))));
  });
}
async function nodeCenter(page: import("@playwright/test").Page, id?: number) {
  const sel = id ? `[data-node-id="${id}"]` : ".km-node";
  const pts = await page.locator(sel).evaluateAll((els) =>
    els.map((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })
      .filter((b) => b.w > 15 && b.x + b.w > 40 && b.y + b.h > 100 && b.y < 700)
      .map((b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })));
  return pts[0] ?? null;
}
const canvasW = (page: import("@playwright/test").Page) => page.locator(".km-canvas").evaluate((el) => (el as HTMLElement).style.width);

test("tapfix: coarse double-tap opens edit modal and it stays (5 runs)", async ({ browser }) => {
  const ctx = await browser.newContext({ ...devices["Pixel 7"], locale: "vi-VN" });
  const page = await ctx.newPage(); await seed(page); await page.goto("/");
  await expect.poll(() => page.evaluate(() => window.matchMedia("(pointer: coarse)").matches)).toBe(true);
  await page.waitForTimeout(2000);
  for (let run = 0; run < 5; run++) {
    const c = await nodeCenter(page); expect(c).not.toBeNull();
    await page.touchscreen.tap(c!.x, c!.y);
    const c2 = await nodeCenter(page);
    await page.touchscreen.tap(c2?.x ?? c!.x, c2?.y ?? c!.y);
    await expect(page.locator(".km-editmodal"), `run ${run} modal visible`).toBeVisible({ timeout: 8000 });
    await page.waitForTimeout(1000);
    await expect(page.locator(".km-editmodal"), `run ${run} modal still open after 1s + synthetic click`).toBeVisible();
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
  }
  await ctx.close();
});

test("tapfix: overview-zoom single tap picks only, zoom unchanged", async ({ browser }) => {
  const ctx = await browser.newContext({ ...devices["Pixel 7"], locale: "vi-VN" });
  const page = await ctx.newPage(); await seed(page); await page.goto("/");
  await expect.poll(() => page.evaluate(() => window.matchMedia("(pointer: coarse)").matches)).toBe(true);
  await page.waitForTimeout(2000);
  const before = await canvasW(page);
  const c = await nodeCenter(page); expect(c).not.toBeNull();
  await page.touchscreen.tap(c!.x, c!.y);
  await page.waitForTimeout(800);
  expect(await canvasW(page)).toBe(before);
  // no branch-focus entry: no node carries the branch-out dim class
  await expect(page.locator('.km-node.branch-out')).toHaveCount(0);
  await ctx.close();
});

test("tapfix: floatbar stays above dock at 360 and 390 with low node", async ({ browser }) => {
  for (const width of [360, 390]) {
    const ctx = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true, locale: "vi-VN" });
    const page = await ctx.newPage(); await seed(page); await page.goto("/");
    await expect.poll(() => page.evaluate(() => window.matchMedia("(pointer: coarse)").matches)).toBe(true);
    await page.waitForTimeout(2000);
    // pick the lowest visible node to force bottom anchoring
    const low = await page.locator(".km-node").evaluateAll((els) => {
      const boxes = els.map((el) => { const r = el.getBoundingClientRect(); return { id: el.getAttribute("data-node-id"), y: r.y + r.height / 2, x: r.x + r.width / 2, w: r.width, h: r.height }; }).filter((b) => b.w > 15);
      boxes.sort((a, b) => b.y - a.y); return boxes[0] ?? null;
    });
    expect(low).not.toBeNull();
    await page.touchscreen.tap(low!.x, low!.y);
    await page.waitForTimeout(900);
    const bar = page.locator(".km-floatbar");
    if (await bar.isVisible().catch(() => false)) {
      const rects = await page.evaluate(() => {
        const f = document.querySelector(".km-floatbar")?.getBoundingClientRect();
        const d = document.querySelector(".km-dock")?.getBoundingClientRect();
        return f && d ? { fbBottom: f.bottom, dockTop: d.top, dockVisible: d.height > 0 } : null;
      });
      expect(rects).not.toBeNull();
      if (rects!.dockVisible) expect(rects!.fbBottom).toBeLessThanOrEqual(rects!.dockTop - 8 + 1);
    }
    await ctx.close();
  }
});
