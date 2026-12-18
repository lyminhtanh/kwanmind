import { readFileSync } from "fs";
import { expect, test, type Page } from "@playwright/test";

// Cleanfix-B (audit B-mobile §3/§5/§7): dock buttons never overlap at phone
// widths; touch topic edit is a centred modal unaffected by canvas zoom.

async function visibleNodeCenter(page: Page): Promise<{ x: number; y: number } | null> {
  const pts = await visibleNodePoints(page);
  return pts[0] ?? null;
}

async function visibleNodePoints(page: Page): Promise<{ x: number; y: number }[]> {
  const boxes = await page.locator(".km-node").evaluateAll((els) =>
    els.map((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }),
  );
  const vw = page.viewportSize()?.width ?? 390;
  const vh = page.viewportSize()?.height ?? 844;
  return boxes
    .filter((b) => b.w > 20 && b.x + b.w > 50 && b.x < vw - 50 && b.y + b.h > 100 && b.y < vh - 170)
    .map((b) => ({ x: Math.min(Math.max(b.x + b.w / 2, 50), vw - 50), y: Math.min(Math.max(b.y + b.h / 2, 100), vh - 170) }))
    .slice(0, 6);
}

async function openEditorViaEditButton(page: Page) {
  // try distinct candidate nodes (at max zoom some taps land on canvas/edges)
  const pts = await visibleNodePoints(page);
  const pts2 = pts.length > 0 ? pts : await (await page.waitForTimeout(800), visibleNodePoints(page));
  expect(pts2.length, "a node is visible to tap").toBeGreaterThan(0);
  for (const c of pts2) {
    await page.touchscreen.tap(c.x, c.y);
    await page.waitForTimeout(700);
    const edit = page.locator(".km-floatbar button.km-float-edit");
    if (await edit.isVisible().catch(() => false)) {
      const eb = await edit.boundingBox().catch(() => null);
      if (eb) await page.touchscreen.tap(eb.x + eb.width / 2, eb.y + eb.height / 2);
      else await edit.tap({ timeout: 5000 }).catch(() => {});
      await expect(page.locator(".km-editmodal")).toBeVisible({ timeout: 5000 });
      return;
    }
  }
  // fallback: double-tap a node (kept shortcut) opens the editor directly
  const c = pts[0];
  await page.touchscreen.tap(c.x, c.y);
  await page.waitForTimeout(120);
  await page.touchscreen.tap(c.x, c.y);
  await page.waitForTimeout(800);
  if (await page.locator(".km-editmodal").isVisible().catch(() => false)) return;
  throw new Error("could not open editor via Sửa button");
}

test("dock buttons do not overlap at 390 and 360 (clean mode)", async ({ browser }) => {
  for (const width of [390, 360]) {
    const ctx = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true, locale: "vi-VN" });
    const page = await ctx.newPage();
    await page.goto("/");
    await page.waitForTimeout(1200); // let hydration settle the dock plan
    const data = await page.evaluate(() => {
      const dock = document.querySelector(".km-dock");
      const btns = [...(dock?.querySelectorAll("button") ?? [])].map((b) => {
        const r = b.getBoundingClientRect();
        return { label: b.getAttribute("aria-label") ?? b.textContent ?? "", x: r.x, y: r.y, w: r.width, h: r.height };
      }).filter((b) => b.w > 0 && b.h > 0);
      return btns;
    });
    expect(data.length).toBeGreaterThanOrEqual(5);
    // Reaudit2-B (ADR 0153): clean mobile dock is exactly ONE row.
    const rows = new Set(data.map((b) => Math.round(b.y)));
    expect(rows.size, `dock rows at ${width}px: ${[...rows].join(",")}`).toBe(1);
    for (const b of data) {
      expect(b.w, `${b.label} width`).toBeGreaterThanOrEqual(44);
      expect(b.h, `${b.label} height`).toBeGreaterThanOrEqual(44);
      expect(b.x, `${b.label} left in viewport`).toBeGreaterThanOrEqual(0);
      expect(b.x + b.w, `${b.label} right in viewport`).toBeLessThanOrEqual(width);
    }
    for (let i = 0; i < data.length; i++) for (let j = i + 1; j < data.length; j++) {
      const a = data[i], b = data[j];
      const overlap = a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1;
      expect(overlap, `${a.label} overlaps ${b.label}`).toBe(false);
    }
    await ctx.close();
  }
});

test("touch edit modal stays in viewport and commits at max zoom-in", async ({ browser }) => {
  test.setTimeout(90_000);
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, locale: "vi-VN" });
  // seed onboarding-done + welcome-seen + recent-changes stamp (as e2e/seed-state.json)
  const seedItems = JSON.parse(readFileSync("e2e/seed-state.json", "utf8")).origins[0].localStorage;
  await ctx.addInitScript((items) => { for (const i of items) localStorage.setItem(i.name, i.value); localStorage.setItem("kwanmind.easyRead", "on"); }, seedItems);
  const page = await ctx.newPage();
  await page.goto("/");
  await page.waitForTimeout(2000); // let fit/layout settle before zooming (as in the audit captures)
  // Zoom in via the dock zoom popover (easy-narrow dock has no inline
  // zoomstep; the popover stays open across repeated ＋ taps).
  const moreBtn = page.locator(".km-dock-more > button").first();
  await expect(moreBtn).toBeVisible({ timeout: 10000 });
  await moreBtn.tap();
  await page.waitForTimeout(400);
  const zoomIn = page.locator(".km-zoompop").getByText(/Phóng to|Zoom in/);
  await expect(zoomIn.first()).toBeVisible({ timeout: 10000 });
  for (let i = 0; i < 10; i++) {
    const b = await zoomIn.first().boundingBox({ timeout: 3000 }).catch(() => null);
    if (b) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    await page.waitForTimeout(250);
  }
  await page.keyboard.press("Escape").catch(() => {});
  await page.waitForTimeout(800);
  await openEditorViaEditButton(page);
  const m = page.locator(".km-editmodal");
  const box = await m.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(360);
  expect(box!.y + box!.height).toBeLessThanOrEqual(740);
  // Reaudit2-B (ADR 0153): modal centred in the visual viewport, not top-stuck.
  expect(Math.abs(box!.y + box!.height / 2 - 740 / 2)).toBeLessThan(740 * 0.15);
  const ta = page.locator(".km-editmodal textarea");
  const font = await ta.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(font).toBeGreaterThanOrEqual(16);
  const unique = `Bản sửa zoom ${Date.now()}`;
  await ta.fill(unique);
  await page.locator(".km-edit-btn-done").tap();
  await expect(page.locator(".km-editmodal")).toHaveCount(0);
  await expect(page.locator(".km-node .tx", { hasText: unique }).first()).toBeVisible();
  await ctx.close();
});

test("Welcome closes when touch editing starts", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "vi-VN" });
  // onboarding/recent seeded, Welcome left unseen so it shows before the edit
  const seedItems = JSON.parse(readFileSync("e2e/seed-state.json", "utf8")).origins[0].localStorage.filter((i: { name: string }) => i.name !== "kwanmind.welcome.v1");
  await ctx.addInitScript((items) => { for (const i of items) localStorage.setItem(i.name, i.value); localStorage.removeItem("kwanmind.welcome.v1"); localStorage.setItem("kwanmind.easyRead", "on"); }, seedItems);
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page.locator(".km-welcome")).toBeVisible();
  await page.waitForTimeout(1500); // let fit/layout settle before measuring nodes
  await openEditorViaEditButton(page);
  await expect(page.locator(".km-welcome")).toHaveCount(0);
  await ctx.close();
});
