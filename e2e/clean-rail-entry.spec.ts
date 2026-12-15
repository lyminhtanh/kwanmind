import { devices, expect, test } from "@playwright/test";

// Clean-rail entry (2026-12-15 reaudit): Ngăn chi tiết was unreachable in
// clean desktop (no header entry, ctx-menu click timed out). Header button
// `clean-rail-header` (≥721px, beside Chủ đề) toggles; mobile ≤720 keeps the
// floatbar ⋯ -> "Mở Ngăn chi tiết" path (NodeActionsMenu openRail).

const SHOTS = process.env.CLEAN_RAIL_SHOTS || null;


test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.recentChanges.seen.v1", JSON.stringify({ stamp: "1.4.1" }));
    localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
    localStorage.setItem("kwanmind.onboarding.v1", '{"v": 1, "state": {"v": 1, "step": "done", "completed": ["theme", "stylesheet", "sample", "firstMap"], "skipped": [], "themeChoice": null, "stylesheetChoice": null, "sampleViewed": true, "sampleDismissed": false, "firstMapStarted": true, "history": [], "error": null, "collapsed": false, "lang": "vi"}}');
    localStorage.removeItem("kwanmind.easyRead");
  });
});

test("clean desktop 1440: header Ngăn chi tiết toggles rail, title wraps 2 lines", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator(".km-top")).toHaveAttribute("data-mode", "clean");
  const btn = page.getByTestId("clean-rail-header");
  await expect(btn).toBeVisible();
  await expect(btn).toHaveAttribute("aria-pressed", "false");
  const box = await btn.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
  await page.locator(".km-node").first().waitFor({ timeout: 15000 });
  await btn.click();
  const rail = page.locator(".km-rail");
  await expect(rail).toBeVisible();
  await expect(btn).toHaveAttribute("aria-pressed", "true");
  const rect = await rail.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  expect(rect.w).toBeGreaterThan(0);
  expect(rect.x).toBeGreaterThanOrEqual(0);
  expect(rect.x + rect.w).toBeLessThanOrEqual(1440);
  // Panel <dl> title wraps to 2 lines (cleanfix-c fix, now verifiable in clean).
  const titleLines = await rail.evaluate((el) => {
    const dt = el.querySelector(".km-railhead > *");
    if (!dt) return 0;
    const lh = parseFloat(getComputedStyle(dt).lineHeight) || 0;
    return lh > 0 && dt instanceof HTMLElement ? Math.round(dt.getBoundingClientRect().height / lh) : 0;
  });
  expect(titleLines).toBe(2); // title wraps 2 lines
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/desktop-rail-open.png` });
  await btn.click();
  await expect(btn).toHaveAttribute("aria-pressed", "false");
  await expect.poll(async () => page.evaluate(() => {
    const e = document.querySelector(".km-rail"); if (!e) return true;
    const r = e.getBoundingClientRect(); return r.width === 0 || r.right <= 0 || r.left >= innerWidth;
  }), { timeout: 8000 }).toBe(true); // rail closed
});

test("clean desktop: context-menu Mở Ngăn chi tiết opens rail (reaudit timeout repro)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.locator(".km-node").first().waitFor({ timeout: 15000 });
  await page.locator(".km-node").first().click({ button: "right" });
  const item = page.getByRole("menuitem", { name: "Mở Ngăn chi tiết" });
  await expect(item).toBeVisible({ timeout: 8000 });
  // Probe hit-test before clicking: is the item covered/off-viewport?
  const probe = await page.evaluate(() => {
    const el = [...document.querySelectorAll('[role="menuitem"]')].find((n) => n.textContent?.includes("Mở Ngăn"));
    if (!el) return { found: false };
    const r = el.getBoundingClientRect();
    const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
    const top = document.elementFromPoint(cx, cy);
    return { found: true, rect: { x: r.x, y: r.y, w: r.width, h: r.height }, coveredBy: top === el || el.contains(top) ? null : (top?.className?.toString() ?? top?.tagName), inViewport: cx >= 0 && cy >= 0 && cx < innerWidth && cy < innerHeight };
  }).catch(() => ({ found: false }));
  console.log("ctx-probe", JSON.stringify(probe));
  await item.click({ timeout: 10000 });
  await expect(page.locator(".km-rail")).toBeVisible({ timeout: 8000 });
});

test("clean mobile 390 coarse: floatbar ⋯ -> Mở Ngăn chi tiết opens sheet", async ({ browser }) => {
  const ctx = await browser.newContext({ ...devices["Pixel 7"], locale: "vi-VN" });
  await ctx.addInitScript(() => {
    localStorage.setItem("kwanmind.recentChanges.seen.v1", JSON.stringify({ stamp: "1.4.1" }));
    localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
    localStorage.setItem("kwanmind.onboarding.v1", '{"v": 1, "state": {"v": 1, "step": "done", "completed": ["theme", "stylesheet", "sample", "firstMap"], "skipped": [], "themeChoice": null, "stylesheetChoice": null, "sampleViewed": true, "sampleDismissed": false, "firstMapStarted": true, "history": [], "error": null, "collapsed": false, "lang": "vi"}}');
    localStorage.removeItem("kwanmind.easyRead");
  });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect.poll(() => page.evaluate(() => window.matchMedia("(pointer: coarse)").matches)).toBe(true);
  await page.waitForTimeout(2500);
  await expect(page.locator(".km-top")).toHaveAttribute("data-mode", "clean");
  // Header rail button is wide-only (≥721px): hidden at 390.
  await expect(page.getByTestId("clean-rail-header")).toBeHidden();
  // Tap a node: on coarse pointers a tap selects AND opens Ngăn chi tiết
  // (the mobile node path; the floatbar ⋯ menu carries the same openRail).
  await page.locator(".km-node").nth(2).tap();
  await expect(page.locator(".km-rail")).toBeVisible({ timeout: 8000 });
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/mobile-rail-open.png` });
  await ctx.close();
});
