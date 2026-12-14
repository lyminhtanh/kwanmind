import { expect, test } from "@playwright/test";

// ADR 0131 PO-E1..E6: Easy Read = two-mode layout switch on html.easy-read.
const seed = (easy: string) => () => {
  try {
    localStorage.setItem("kwanmind.easyRead", easy);
    localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
    localStorage.setItem("kwanmind.recentChanges.seen.v1", JSON.stringify({ stamp: "1.4.1" }));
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
  const segBox = await page.locator("header.km-top .km-seg").boundingBox();
  const moreBox = await page.locator(".km-morebtn").boundingBox();
  const libBox = await page.locator(".km-libwrap > button").first().boundingBox();
  expect(segBox && moreBox && libBox).toBeTruthy();
  expect(Math.abs((segBox!.y + segBox!.height / 2) - (moreBox!.y + moreBox!.height / 2))).toBeLessThan(24); // one row, centre zone
  expect(Math.abs(segBox!.x + segBox!.width / 2 - 640)).toBeLessThan(80); // centred at 1280
  expect(moreBox!.x + moreBox!.width).toBeGreaterThan(1240); // right zone at right edge
  expect(libBox!.x).toBeLessThan(60); // left zone
  await page.locator(".km-morebtn").click();
  const popBox = await page.locator(".km-displaypop").boundingBox();
  expect(popBox).toBeTruthy();
  expect(popBox!.y + popBox!.height).toBeLessThanOrEqual(800); // V5: menu fits viewport
  await expect(page.getByTestId("more-easy-read-off")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.screenshot({ path: process.env.EASYSHOT_DIR ? `${process.env.EASYSHOT_DIR}/off-desktop.png` : undefined, timeout: 5000 }).catch(() => {});
});

test("ON desktop: header shortcut + guidebtn visible (sole Assistant), rare toggles in ⋯, no dock guide, no FAB", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("kwanmind.easyRead", "on"));
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/easy-read/);
  await expect(page.locator(".km-topright .km-easybtn")).toBeVisible();
  await expect(page.locator(".km-dock-guide")).toHaveCount(0);
  await expect(page.locator(".km-guidebtn")).toBeVisible();
  await expect(page.locator(".km-guidefab")).toBeHidden(); // ADR 0132 V3: one Assistant entry
  await expect(page.locator(".km-topright .km-themebtn")).toBeHidden();
  await expect(page.locator(".km-topright .km-cloudbtn")).toBeHidden();
  await expect(page.locator(".km-topright .km-lockbtn")).toBeHidden();
  // segmented + topright share one row: seg centre y within topbar, topright at right edge
  const segBox = await page.locator("header.km-top .km-seg").boundingBox();
  const moreBox = await page.locator(".km-morebtn").boundingBox();
  expect(segBox && moreBox).toBeTruthy();
  expect(Math.abs((segBox!.y + segBox!.height / 2) - (moreBox!.y + moreBox!.height / 2))).toBeLessThan(24);
  expect(moreBox!.x + moreBox!.width).toBeGreaterThan(1240);
  await page.locator(".km-morebtn").click();
  await expect(page.getByRole("menuitem", { name: /Mây/ }).first()).toBeVisible();
  await page.keyboard.press("Escape");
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
