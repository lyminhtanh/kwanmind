import { expect, test } from "@playwright/test";

// ADR 0136 (audit A-desktop rerun V5/N1/N2/N3 + V8): desktop worded header,
// one Library label, ⋯ popover ceiling follows measured topbar, theme pill
// ellipsis, ON dock zoom readout.
const seed = (easy: string) => () => {
  try {
    localStorage.setItem("kwanmind.easyRead", easy);
    localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
    localStorage.setItem("kwanmind.recentChanges.seen.v1", JSON.stringify({ stamp: "1.4.1" }));
  } catch { /* storage unavailable in init */ }
};

test("ON desktop 1440x900: guidebtn one-line worded, Library single visible label, dock % readout", async ({ page }) => {
  await page.addInitScript(seed("on"));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("kwanmind.easyRead", "on"));
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/easy-read/);
  const measureGuide = () => page.locator(".km-guidebtn .km-easy-label").evaluate((el) => {
    const btn = el.closest("button")!;
    const r = btn.getBoundingClientRect();
    const lr = el.getBoundingClientRect();
    const svg = btn.querySelector("svg");
    const sr = svg?.getBoundingClientRect();
    return { w: r.width, h: r.height, lines: Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight || "20")), labelH: lr.height, iconBeside: !!sr && sr.right <= lr.left + 1 && Math.abs(sr.top - lr.top) < Math.max(sr.height, lr.height) };
  });
  await expect.poll(async () => (await measureGuide()).w, { timeout: 10000 }).toBeGreaterThan(64);
  const guide = await measureGuide();
  expect(guide.h).toBeGreaterThanOrEqual(48);
  expect(guide.h).toBeLessThanOrEqual(56);
  expect(guide.lines).toBe(1);
  expect(guide.iconBeside).toBe(true);
  await expect(page.locator(".km-libwrap > button .km-libwrap-short")).toBeHidden();
  await expect(page.locator(".km-libwrap > button .km-libwrap-full")).toBeVisible();
  await expect(page.locator(".km-libwrap > button")).toHaveAttribute("aria-label", /Thư viện|Library/);
  const visibleLabels = await page.locator(".km-libwrap > button .km-easy-label:visible").count();
  expect(visibleLabels).toBe(1);
  await expect(page.locator(".km-dock .km-scaleval-btn")).toBeVisible();
  await expect(page.locator(".km-dock .km-scaleval-btn")).toContainText("%");
});

test("desktop ⋯ menu: bottom within viewport, internal scroll reaches last item; Display theme pill ellipsises", async ({ page }) => {
  await page.addInitScript(seed("on"));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("kwanmind.easyRead", "on"));
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/easy-read/);
  await page.locator(".km-morebtn").click();
  const pop = page.locator(".km-displaypop");
  const box = await pop.boundingBox();
  expect(box).toBeTruthy();
  expect(box!.y + box!.height).toBeLessThanOrEqual(901);
  expect(box!.y).toBeGreaterThanOrEqual(0);
  await pop.evaluate((el) => { el.scrollTop = el.scrollHeight; });
  const lastBtn = pop.locator("button:visible").last();
  await expect(lastBtn).toBeVisible();
  // into Display page: theme pills must not overflow their own box
  const displayRow = page.getByRole("button", { name: /Hiển thị|Display/ }).first();
  if (await displayRow.count()) {
    await displayRow.click().catch(() => {});
    const overflow = await page.locator(".km-displaypop .km-popseg button").first().evaluate((el) => el.scrollWidth <= el.clientWidth + 1);
    expect(overflow).toBe(true);
  }
});
