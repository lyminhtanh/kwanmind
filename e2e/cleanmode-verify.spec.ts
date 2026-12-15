import { readFileSync } from "fs";
import { devices, expect, test } from "@playwright/test";

// Cleanmode re-verify (2026-12-15 reaudit round): probes run under a real
// coarse-pointer device descriptor (Pixel 7: hasTouch + isMobile), and the
// in-page matchMedia('(pointer: coarse)') assertion gates every touch claim —
// the reaudit's emulation lacked a coarse pointer, so its "no edit button /
// inline editor / 14px" mobile findings were artifacts.

const seedItems = JSON.parse(readFileSync("e2e/seed-state.json", "utf8")).origins[0].localStorage as { name: string; value: string }[];

async function nodeCenter(page: import("@playwright/test").Page) {
  const pts = await page.locator(".km-node").evaluateAll((els) =>
    els
      .map((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })
      .filter((b) => b.w > 20 && b.x + b.w > 50 && b.x < 362 && b.y + b.h > 120 && b.y < 620)
      .map((b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })),
  );
  return pts[0] ?? null;
}

test("coarse double-tap on a node opens the centred edit modal (clean)", async ({ browser }) => {
  const ctx = await browser.newContext({ ...devices["Pixel 7"], locale: "vi-VN" });
  await ctx.addInitScript((items) => { for (const i of items) localStorage.setItem(i.name, i.value); }, seedItems);
  const page = await ctx.newPage();
  await page.goto("/");
  // Gate: this device must really report a coarse pointer in-page.
  await expect.poll(() => page.evaluate(() => window.matchMedia("(pointer: coarse)").matches)).toBe(true);
  await page.waitForTimeout(2500);
  const c = await nodeCenter(page);
  expect(c, "a node is visible to tap").not.toBeNull();
  await page.touchscreen.tap(c!.x, c!.y);
  // First tap at overview zoom recentres/zooms: re-measure the same canvas
  // then tap again immediately (the second tap lands on the moved node).
  const c2 = await nodeCenter(page);
  await page.touchscreen.tap(c2?.x ?? c!.x, c2?.y ?? c!.y);
  const modal = page.locator(".km-editmodal");
  await expect(modal).toBeVisible({ timeout: 8000 });
  const font = await page.locator(".km-editmodal textarea").evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(font).toBeGreaterThanOrEqual(16);
  const box = await modal.boundingBox();
  const vp = page.viewportSize()!;
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(vp.width);
  expect(box!.y + box!.height).toBeLessThanOrEqual(vp.height);
  await ctx.close();
});

test("fresh profile: onboarding shows alone — no Welcome card stacked over it (clean)", async ({ browser }) => {
  const ctx = await browser.newContext({ ...devices["Pixel 7"], locale: "vi-VN" });
  // Truly fresh: strip the seeded onboarding/welcome/recent stamps before app code runs.
  await ctx.addInitScript(() => { localStorage.removeItem("kwanmind.onboarding.v1"); localStorage.removeItem("kwanmind.welcome.v1"); });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page.locator(".km-ob-card, .km-ob-bar")).toBeVisible({ timeout: 10000 });
  await expect(page.locator(".km-welcome")).toHaveCount(0);
  await expect(page.locator("[data-hint-id]")).toHaveCount(0);
  await ctx.close();
});

test("find jump in clean mode centres the topic without opening the detail sheet", async ({ browser }) => {
  const ctx = await browser.newContext({ ...devices["Pixel 7"], locale: "vi-VN" });
  await ctx.addInitScript((items) => { for (const i of items) localStorage.setItem(i.name, i.value); }, seedItems);
  const page = await ctx.newPage();
  await page.goto("/");
  await page.waitForTimeout(2500);
  await page.keyboard.press("Control+f");
  const panel = page.getByRole("dialog", { name: "Tìm và thay thế…" });
  const findInput = panel.getByRole("textbox", { name: "Tìm" });
  await expect(findInput).toBeVisible({ timeout: 8000 });
  await findInput.fill("the");
  await expect.poll(async () => (await page.locator(".km-frcount").textContent()) ?? "").not.toContain("0 chỗ khớp");
  await expect(panel).toContainText("Khớp 1/3");
  await panel.getByRole("button", { name: "Tiếp theo" }).click();
  await page.waitForTimeout(1200);
  // Closed rail is parked fully below the viewport (transform), which
  // Playwright's :visible still counts — assert the rect, not visibility.
  const railOffscreen = await page.evaluate(() => {
    const e = document.querySelector(".km-rail");
    if (!e) return true;
    const r = e.getBoundingClientRect();
    return r.y >= innerHeight || r.bottom <= 0 || r.width === 0;
  });
  expect(railOffscreen, "detail sheet stays off-screen after find jump").toBe(true);
  await expect.poll(async () => page.evaluate(() => {
    const el = document.querySelector(".km-node.sel");
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return Math.abs(r.x + r.width / 2 - innerWidth / 2) < innerWidth * 0.35;
  }), { timeout: 8000 }).toBe(true);
  await ctx.close();
});

test("clean topbar has no save/cloud/lock status icons beside the ⋯ menu", async ({ browser }) => {
  const ctx = await browser.newContext({ ...devices["Pixel 7"], locale: "vi-VN" });
  await ctx.addInitScript((items) => { for (const i of items) localStorage.setItem(i.name, i.value); }, seedItems);
  const page = await ctx.newPage();
  await page.goto("/");
  await page.waitForTimeout(2500);
  // Seed state is clean mode (Easy Read off).
  await expect(page.locator(".km-top")).toHaveAttribute("data-mode", "clean");
  await expect(page.locator(".km-header-save")).toHaveCount(0);
  await expect(page.locator(".km-cloudbtn")).toHaveCount(0);
  await expect(page.locator(".km-lockbtn")).toHaveCount(0);
  await ctx.close();
});
