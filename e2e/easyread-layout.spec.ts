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
  await expect(page.locator(".km-topright .km-guidebtn")).toBeVisible(); // clean desktop: Trợ lý own header button
  await expect(page.locator(".km-presentbtn")).toBeVisible();
  await expect(page.locator(".km-morebtn")).toBeVisible();
  await expect(page.locator(".km-guidefab")).toBeHidden();
  await expect(page.locator(".km-dock-guide")).toHaveCount(0); // clean desktop: Trợ lý in header, not dock
  const lib = page.locator(".km-libwrap > button").first();
  const box = await lib.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(48); // ADR 0135: OFF Library >=48px
  // ADR 0145: Clean mode hides the Bản đồ/Dàn ý seg entirely (no Dàn ý switch)
  await expect(page.locator("header.km-top .km-seg")).toHaveCount(0);
  const moreBox = await page.locator(".km-morebtn").boundingBox();
  const libBox = await page.locator(".km-libwrap > button").first().boundingBox();
  expect(moreBox && libBox).toBeTruthy();
  expect(Math.abs((libBox!.y + libBox!.height / 2) - (moreBox!.y + moreBox!.height / 2))).toBeLessThan(24); // one row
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

test("OFF mobile: assistant floats beside or above the six controls", async ({ page }) => {
  await page.addInitScript(seed("off"));
  await page.setViewportSize({ width: 360, height: 720 });
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("kwanmind.easyRead", "off"));
  await page.reload();
  const fab = page.locator(".km-dockw > .km-dock-guide");
  await expect(fab).toBeVisible();
  await expect(page.locator(".km-dock button:visible")).toHaveCount(6);
  for (const width of [320, 390, 360]) {
    await page.setViewportSize({ width, height: 720 });
    const dock = (await page.locator(".km-dock").boundingBox())!;
    const box = (await fab.boundingBox())!;
    expect(box.width).toBe(48);
    expect(box.height).toBe(48);
    if (width === 320) expect(dock.y - box.y - box.height).toBe(8);
    if (width === 390) expect(box.x - dock.x - dock.width).toBe(8);
  }
  await page.locator(".km-dock-collapse").click();
  await expect(fab).toBeVisible();
  await expect(page.locator(".km-dock-expand svg")).toBeVisible();
  await page.locator(".km-dock-expand").click();
  await expect(page.locator(".km-dock .km-detailcol button").first()).toBeHidden(); // one-row clean dock: detail in zoom popover
  const boxes = await page.locator(".km-dock-guide, .km-dock-undo, .km-dock-redo, .km-dock-collapse").evaluateAll((els) =>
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

// ADR 0135 rerun (B-mobile): OFF scrim full viewport, Library >=48, zoom steppers symbol-only; ON header-save hidden <=480.
test("ADR0135 OFF mobile 360: scrim covers viewport, Library >=48, zoom labels hidden", async ({ page }) => {
  await page.addInitScript(seed("off"));
  await page.setViewportSize({ width: 360, height: 720 });
  await page.goto("/"); await page.evaluate(() => localStorage.setItem("kwanmind.easyRead", "off")); await page.reload();
  // ADR 0138 §4: post-mount hydration tick — wait for the header to settle before measuring.
  await expect(page.locator(".km-libwrap > button:not(.km-drawerscrim)").first()).toBeVisible();
  // ADR 0138 §4: boundingBox can still be null in the first frame after the
  // hydration tick re-renders the header — poll until a box exists.
  let libBox: { width: number; height: number } | null = null;
  await expect.poll(async () => { libBox = await page.locator(".km-libwrap > button:not(.km-drawerscrim)").first().boundingBox(); return libBox !== null; }, { timeout: 10000 }).toBe(true);
  expect(libBox && (libBox as { width: number }).width >= 48 && (libBox as { height: number }).height >= 48).toBeTruthy();
  await page.setViewportSize({ width: 1000, height: 720 }); await page.waitForTimeout(400); await page.setViewportSize({ width: 360, height: 720 });
  await page.waitForFunction(() => document.querySelectorAll(".km-zoomstep").length > 0, undefined, { timeout: 20000 }).catch(() => {});
  if (await page.locator(".km-dock-expand").isVisible().catch(() => false)) await page.locator(".km-dock-expand").click();
  await expect(page.locator(".km-zoomstep .km-docklab").first()).toBeHidden();
  await expect(page.locator(".km-zoomstep").first()).toHaveAttribute("aria-label", /Giảm|Zoom out/);
  await page.locator(".km-libwrap > button:not(.km-drawerscrim)").first().click();
  const scrim = await page.locator(".km-drawerscrim").boundingBox();
  expect(scrim && scrim.width > 300 && scrim.height > 600).toBeTruthy();
});
test("ADR0135 ON mobile 360: header save hidden, title wider", async ({ page }) => {
  await page.addInitScript(seed("on"));
  await page.setViewportSize({ width: 360, height: 720 });
  await page.goto("/"); await page.evaluate(() => localStorage.setItem("kwanmind.easyRead", "on")); await page.reload();
  await expect(page.locator(".km-top .km-header-save")).toBeHidden();
  await expect(page.locator(".km-top .km-mapname").first()).toBeVisible();
  // ADR 0138 §4: same post-hydration first-frame race as the OFF scrim spec — poll for a box.
  let titleBox: { width: number } | null = null;
  await expect.poll(async () => { titleBox = await page.locator(".km-top .km-mapname").first().boundingBox(); return titleBox !== null; }, { timeout: 10000 }).toBe(true);
  expect(titleBox && (titleBox as { width: number }).width > 40).toBeTruthy();
});

// ADR 0138 §1 (rerun3 B-mobile): OFF ≤480 the fit button is icon-only like
// −/＋ — no visible "Vừa khung" text, cells ≥48px, no neighbour overlap.
test("ADR0138 OFF 360+390: zoom fit icon-only, no overlap, no h-overflow", async ({ page }) => {
  await page.addInitScript(seed("off"));
  for (const w of [360, 390]) {
    await page.setViewportSize({ width: w, height: 740 });
    await page.goto("/");
    const fit = page.locator(".km-dock .km-zoomfit, .km-dock .km-dock-fit").first();
    await expect(fit).toBeVisible();
    // ADR 0138 §1: no visible fit word overflow at ≤480 OFF — label hidden
    // (icon-only seg cell) or fully inside a wide-enough button.
    const fitOk = await fit.evaluate((el) => {
      const lab = el.querySelector(".km-docklab");
      if (!lab) return true;
      const st = getComputedStyle(lab);
      if (st.display === "none") return true;
      return lab.scrollWidth <= el.clientWidth + 1;
    });
    expect(fitOk).toBe(true);
    const cells = page.locator(".km-dock .km-seg > button");
    const boxes = [];
    for (let i = 0; i < (await cells.count()); i++) boxes.push(await cells.nth(i).boundingBox());
    for (const b of boxes) { expect(b).not.toBeNull(); expect(b!.width).toBeGreaterThanOrEqual(48); expect(b!.height).toBeGreaterThanOrEqual(48); }
    const sorted = boxes.filter(Boolean).sort((a, b) => a!.y - b!.y || a!.x - b!.x);
    for (let i = 1; i < sorted.length; i++) {
      if (Math.abs(sorted[i]!.y - sorted[i - 1]!.y) > 4) continue; // different dock row
      expect(sorted[i]!.x).toBeGreaterThanOrEqual(sorted[i - 1]!.x + sorted[i - 1]!.width - 6);
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  }
});
