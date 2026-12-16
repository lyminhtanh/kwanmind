import { readFileSync } from "fs";
import { devices, expect, test } from "@playwright/test";

// Reaudit2 agent C (C-detail #2/#9/#3):
// 1. Mobile theme picker (Pixel 7, coarse): popover within the viewport,
//    chips wrap inside it, opening Theme from ⋯ closes the overflow menu,
//    Escape closes the picker.
// 2. Find & replace "Phở" under EN UI finds the VI-only sample leaves
//    (previously 0 matches); a Next jump opens NO detail sheet.

const seedItems = JSON.parse(readFileSync("e2e/seed-state.json", "utf8")).origins[0].localStorage;

test("reaudit2-c: mobile theme picker fits Pixel 7, closes ⋯, Escape closes it", async ({ browser }) => {
  const ctx = await browser.newContext({ ...devices["Pixel 7"], locale: "en-US" });
  await ctx.addInitScript((items) => {
    localStorage.clear();
    for (const i of items) localStorage.setItem(i.name, i.value);
  }, seedItems);
  const page = await ctx.newPage();
  await page.goto("/");
  await expect.poll(() => page.evaluate(() => window.matchMedia("(pointer: coarse)").matches)).toBe(true);

  const more = page.getByRole("button", { name: /More options/ }).first();
  await more.tap();
  const themeEntry = page.locator('[data-testid="more-clean-theme"]');
  await expect(themeEntry).toBeVisible();
  await themeEntry.tap();

  const modal = page.locator('[data-testid="theme-picker-modal"]');
  await expect(modal).toBeVisible();
  // The overflow menu must not survive underneath the picker.
  await expect(themeEntry).toBeHidden();
  const dims = await page.evaluate(() => {
    const m = document.querySelector('[data-testid="theme-picker-modal"]')!;
    const r = m.getBoundingClientRect();
    const seg = document.querySelector(".km-thememodal .km-popseg")!;
    return { vw: window.innerWidth, right: r.right, scrollW: m.scrollWidth, clientW: m.clientWidth, segScrollW: seg.scrollWidth, segClientW: seg.clientWidth };
  });
  expect(dims.right).toBeLessThanOrEqual(dims.vw);
  expect(dims.scrollW).toBeLessThanOrEqual(dims.clientW + 1);
  expect(dims.segScrollW).toBeLessThanOrEqual(dims.segClientW + 1);
  // Full Auto label stays available in the chip title.
  await expect(page.locator('[data-testid="theme-modal-pick-auto"]')).toHaveAttribute("title", /Auto/);

  await page.keyboard.press("Escape");
  await expect(modal).toBeHidden();
  await ctx.close();
});

test("reaudit2-c: Find 'Phở' under EN finds VI-only leaves; Next opens no sheet", async ({ browser }) => {
  // Desktop EN context (the auditor's Ctrl+F path, C-detail #9).
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "en-US" });
  await ctx.addInitScript((items) => {
    localStorage.clear();
    for (const i of items) localStorage.setItem(i.name, i.value);
  }, seedItems);
  const page = await ctx.newPage();
  await page.goto("/");
  await page.locator('[data-node-id="2"]').click();
  await page.keyboard.press("Control+k");
  const paletteInput = page.getByRole("textbox").first();
  await expect(paletteInput).toBeVisible();
  await paletteInput.fill("find and replace");
  await page.keyboard.press("Enter");
  const panel = page.getByRole("dialog", { name: /Find and replace/ });
  await expect(panel).toBeVisible();
  await panel.getByRole("textbox").first().fill("Phở");
  await panel.getByRole("textbox").nth(1).fill("Phở bò");
  await expect(panel).toContainText(/matches in [1-9]\d* topics/);
  await panel.getByRole("button", { name: /Next/ }).click();
  await page.waitForTimeout(500);
  await expect(page.locator(".km-rail")).toBeHidden();
  await ctx.close();
});
