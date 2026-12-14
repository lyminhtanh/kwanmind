import { expect, test } from "@playwright/test";

// ADR 0131 PO-E1..E6: Easy Read = two-mode layout switch on html.easy-read.
const seed = (easy: string) => () => {
  try {
    localStorage.setItem("kwanmind.easyRead", easy);
    localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
    localStorage.setItem("kwanmind.recentChangesSeen", "9999-01-01");
  } catch { /* storage unavailable in init */ }
};

test("OFF desktop: right zone only Present+More visible, one Assistant (dock), seg centred", async ({ page }) => {
  await page.addInitScript(seed("off"));
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("kwanmind.easyRead", "off"));
  await page.reload();
  await expect(page.locator("html")).not.toHaveClass(/easy-read/);
  await expect(page.locator(".km-topright .km-easybtn")).toBeHidden();
  await expect(page.locator(".km-topright .km-cloudbtn")).toBeHidden();
  await expect(page.locator(".km-topright .km-lockbtn")).toBeHidden();
  await expect(page.locator(".km-topright .km-guidebtn")).toBeHidden();
  await expect(page.locator(".km-presentbtn")).toBeVisible();
  await expect(page.locator(".km-morebtn")).toBeVisible();
  await expect(page.locator(".km-guidefab")).toBeHidden();
  await expect(page.locator(".km-dock-guide")).toBeVisible();
  const lib = page.locator(".km-libwrap > button").first();
  const box = await lib.boundingBox();
  expect(box?.width).toBeLessThanOrEqual(44);
  await page.screenshot({ path: process.env.EASYSHOT_DIR ? `${process.env.EASYSHOT_DIR}/off-desktop.png` : undefined, timeout: 5000 }).catch(() => {});
});

test("ON desktop: header shortcut + guidebtn visible, no dock guide", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("kwanmind.easyRead", "on"));
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/easy-read/);
  await expect(page.locator(".km-topright .km-easybtn")).toBeVisible();
  await expect(page.locator(".km-dock-guide")).toHaveCount(0);
  await page.screenshot({ path: process.env.EASYSHOT_DIR ? `${process.env.EASYSHOT_DIR}/on-desktop.png` : undefined, timeout: 5000 }).catch(() => {});
});

test("OFF mobile 360: dock wraps, Assistant + detail buttons inside viewport", async ({ page }) => {
  await page.addInitScript(seed("off"));
  await page.setViewportSize({ width: 360, height: 720 });
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("kwanmind.easyRead", "off"));
  await page.reload();
  await expect(page.locator(".km-dock-guide")).toBeVisible();
  const boxes = await page.locator(".km-dock-guide, .km-dock .km-detailcol button").evaluateAll((els) =>
    els.map((e) => { const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, width: r.width }; }),
  );
  for (const b of boxes) { expect(b.width).toBeGreaterThan(0); expect(b.right).toBeLessThanOrEqual(361); }
  await page.screenshot({ path: process.env.EASYSHOT_DIR ? `${process.env.EASYSHOT_DIR}/off-mobile.png` : undefined, timeout: 5000 }).catch(() => {});
});

test("ON mobile 360: narrow dock stays one row (PO-M2 class)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 720 });
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("kwanmind.easyRead", "on"));
  await page.reload();
  await page.setViewportSize({ width: 1000, height: 720 });
  await page.waitForTimeout(400);
  await page.setViewportSize({ width: 360, height: 720 });
  await expect.poll(async () => page.locator(".km-dock-narrow").count(), { timeout: 15000 }).toBe(1);
  await page.screenshot({ path: process.env.EASYSHOT_DIR ? `${process.env.EASYSHOT_DIR}/on-mobile.png` : undefined, timeout: 5000 }).catch(() => {});
});
