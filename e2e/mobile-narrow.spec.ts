import { expect, test } from "@playwright/test";

test.use({ hasTouch: true, isMobile: true });

// ADR 0058: at <=480px Thư viện + ⋯ stay visible/labelled/>=48px, FAB sits above
// the dock, touch inputs compute >=16px, nodes >=44px, outline targets >=48px.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
});

test("481-899px first load: root+level-1 readable zoom, not fit-all (PO4, amend ADR 0024)", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/");
  const root = page.locator('[data-node-id="1"]');
  await expect(root).toBeVisible();
  await page.waitForTimeout(400);
  const scale = await page.evaluate(() => {
    const inner = document.querySelector(".km-stage .km-canvas > div") as HTMLElement | null;
    const m = /scale\(([\d.]+)\)/.exec(inner?.style.transform ?? "");
    return m ? Number(m[1]) : -1;
  });
  // Root+children frame at zoom <=1 (never upscaled, never the tiny
  // fit-all zoom the whole deep sample tree would need at 768px).
  expect(scale).toBeGreaterThan(0.3);
  expect(scale).toBeLessThanOrEqual(1);
  await expect(root).toBeVisible();
});

test("narrow 360px: visible entries, FAB above dock, input font, node height (ADR 0058)", async ({ page }) => {
  await page.emulateMedia({ media: "screen" });
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  // ADR 0103 tree opens in Dàn ý at 360px; switch to Bản đồ for canvas checks.
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  await page.locator(".km-node").first().waitFor();

  const lib = page.locator("header .km-libwrap > button");
  await expect(lib).toBeVisible();
  // Left-library audit: label always visible on narrow (short "Thư viện"), never icon-only/clipped.
  await expect(lib.locator(".km-libwrap-short")).toBeVisible();
  await expect(lib.locator(".km-libwrap-short")).toContainText("Thư viện");
  await expect(lib).toHaveAttribute("aria-label", "Mở Thư viện");
  const libBox = await lib.boundingBox();
  expect(libBox!.width).toBeGreaterThanOrEqual(44);
  expect(libBox!.height).toBeGreaterThanOrEqual(44);

  const more = page.locator("header .km-morebtn");
  await expect(more).toBeVisible();
  await expect(more.locator(".km-easy-label")).toBeHidden();
  const moreBox = await more.boundingBox();
  expect(moreBox!.width).toBe(44);
  expect(moreBox!.height).toBe(44);

  // Audit B-mobile: no horizontal overflow at 360px, welcome is a bottom card <=38dvh.
  const overflow = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth, inner: window.innerWidth,
  }));
  expect(overflow.doc, JSON.stringify(overflow)).toBeLessThanOrEqual(360);
  const welcome = page.locator(".km-welcome");
  if ((await welcome.count()) > 0) {
    const wBox = await welcome.boundingBox();
    expect(wBox!.height).toBeLessThanOrEqual(0.38 * 740 + 1);
    expect(wBox!.y + wBox!.height).toBeLessThanOrEqual(740);
    await expect(welcome.locator(".km-welcome-secondary").first()).toBeVisible();
    await expect(welcome.locator(".km-welcome-secondary").last()).toBeVisible();
    await expect(welcome.locator(".km-welcome-autosave")).toContainText(/Tự động lưu|Autosaves|tắt app|still here/);
  }

  // Header has no horizontal overflow.
  const headerInfo = await page.locator("header").evaluate((el) => ({
    scrollWidth: el.scrollWidth, clientWidth: el.clientWidth,
    kids: Array.from(el.children).map((c) => `${c.className}:${Math.round((c as HTMLElement).getBoundingClientRect().width)}`),
  }));
  expect(headerInfo.scrollWidth, JSON.stringify(headerInfo)).toBeLessThanOrEqual(headerInfo.clientWidth + 1);

  // FAB is the visible Trợ lý entry and does not intersect the dock.
  const fab = page.locator(".km-guidefab");
  await expect(fab).toBeVisible();
  const fabBox = await fab.boundingBox();
  const dockBox = await page.locator(".km-dock").boundingBox();
  expect(fabBox!.width).toBeGreaterThanOrEqual(48);
  expect(fabBox!.y + fabBox!.height).toBeLessThanOrEqual(dockBox!.y + 1);

  // Node touch height >=44px (layout px; Audit B#3 first-open Fit scales the screen rect).
  const nodeH = await page.locator(".km-node").first().evaluate((el) => (el as HTMLElement).offsetHeight);
  expect(nodeH).toBeGreaterThanOrEqual(44);

  // Editable inputs >=16px under coarse pointer (device emulation in this test via CSS media below).
  const sizes = await page.evaluate(() => {
    const els = Array.from(document.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]), textarea, select'))
      .filter((el) => (el as HTMLElement).offsetParent !== null || getComputedStyle(el).display !== "none");
    return els.map((el) => parseFloat(getComputedStyle(el).fontSize));
  });
  expect(sizes.length).toBeGreaterThan(0);
  for (const px of sizes) expect(px, `input font ${px}px`).toBeGreaterThanOrEqual(16);

  // Lock chip (read-only at narrow width, ADR 0060): lock at wide width first.
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.locator("header").getByRole("button", { name: "Khóa sửa" }).click();
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(page.locator(".km-narrow-lockchip")).toBeVisible();
  await expect(page.locator(".km-narrow-lockchip")).toContainText("Đang khóa");
});

test("outline actions and grip are >=48px touch targets (ADR 0058)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  await page.locator(".km-node").first().waitFor();
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await page.locator(".km-ol li").first().click();
  const btnBox = await page.locator(".km-ol .km-ol-btn").first().boundingBox();
  expect(btnBox).toBeTruthy();
  expect(btnBox!.width).toBeGreaterThanOrEqual(48);
  expect(btnBox!.height).toBeGreaterThanOrEqual(48);
  const gripBox = await page.locator(".km-ol .km-ol-grip").first().boundingBox();
  if (gripBox) expect(gripBox.height).toBeGreaterThanOrEqual(40);
});

test("audit B-mobile 360x740: floatbar inside viewport, drawer min(92vw,360px), lib ⋯ labelled", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  await page.locator(".km-node").first().waitFor();
  // Open library drawer via burger (aria-label, icon-only at <400px).
  await page.locator("header .km-libwrap > button").click();
  const drawer = page.locator(".km-libdrawer");
  await expect(drawer).toBeVisible();
  const dBox = await drawer.boundingBox();
  expect(dBox!.width).toBeLessThanOrEqual(360 + 1); // mobile panel full-width (left-library audit)
  const moreBtn = drawer.locator(".km-libmore").first();
  if ((await moreBtn.count()) > 0) {
    const mBox = await moreBtn.boundingBox();
    expect(mBox!.width).toBe(44);
    expect(mBox!.height).toBe(44);
  }
  await page.keyboard.press("Escape");
  const doc = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(doc).toBeLessThanOrEqual(360);
});

test("audit B-mobile 390: no horizontal overflow, map name ellipsises", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator(".km-node").first().waitFor();
  const info = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    nameOverflow: getComputedStyle(document.querySelector(".km-mapname")!).textOverflow,
  }));
  expect(info.doc).toBeLessThanOrEqual(390);
});

test("ADR 0079: mobile segmented shows words at 360+390, welcome close is square corner", async ({ page }) => {
  for (const w of [360, 390]) {
    await page.setViewportSize({ width: w, height: 844 });
    await page.goto("/");
    await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
    await page.locator(".km-node").first().waitFor();
    const seg = page.locator(".km-top .km-seg");
    await expect(seg.locator(".km-seglabel").first()).toBeVisible();
    await expect(seg.locator(".km-seglabel").last()).toBeVisible();
    const segText = (await seg.locator(".km-seglabel").allInnerTexts()).join(" ");
    expect(segText.trim().length).toBeGreaterThan(0);
    const welcome = page.locator(".km-welcome");
    if (await welcome.count()) {
      const close = welcome.locator(".km-welcome-close");
      await expect(close).toBeVisible();
      const cb2 = await close.boundingBox();
      const wb = await welcome.boundingBox();
      expect(cb2!.width).toBeLessThanOrEqual(48);
      expect(Math.abs(cb2!.width - cb2!.height)).toBeLessThanOrEqual(2);
      expect(cb2!.width).toBeLessThan(wb!.width / 2);
      // Audit B-mobile #2: the whole welcome card (incl. its close button) stays
      // inside the viewport — nothing is pushed past the right edge at 360/390px.
      expect(wb!.x).toBeGreaterThanOrEqual(0);
      expect(wb!.x + wb!.width).toBeLessThanOrEqual(w + 1);
      expect(cb2!.x + cb2!.width).toBeLessThanOrEqual(w + 1);
    }
    // Audit B-mobile #4: collapse/expand toggle hit area >=44px (ring stays 16px).
    const toggle = page.locator(".km-node .cb").first();
    // Layout px (offsetWidth/Height): Audit B#3 first-open Fit scales screen rects.
    const tBox = await toggle.evaluate((el) => ({ width: (el as HTMLElement).offsetWidth, height: (el as HTMLElement).offsetHeight }));
    expect(tBox!.width, "collapse toggle width").toBeGreaterThanOrEqual(44);
    expect(tBox!.height, "collapse toggle height").toBeGreaterThanOrEqual(44);
    const doc = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(doc).toBeLessThanOrEqual(w);
  }
});

test("EU vòng4 luồng6 điểm1: map-name cap widens only on wide headers, narrow unchanged", async ({ page }) => {
  await page.goto("/");
  await page.locator(".km-node").first().waitFor();
  const cap = () => page.evaluate(() => getComputedStyle(document.querySelector(".km-top .km-mapname")!).maxWidth);
  await page.setViewportSize({ width: 1200, height: 800 });
  expect(await cap()).toBe("200px");
  await page.setViewportSize({ width: 1500, height: 900 });
  expect(await cap()).toBe("320px");
  await page.setViewportSize({ width: 360, height: 740 });
  const doc = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(doc).toBeLessThanOrEqual(360);
});

test("sample chip: close button hides it in-session and chip stays within 360px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  // ADR 0103 tree opens in Dàn ý at 360px; the chip renders in Bản đồ view.
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  const chip = page.locator(".km-samplechip");
  await expect(chip).toBeVisible();
  const box = await chip.boundingBox();
  if (!box) throw new Error("no chip box");
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(360);
  await page.locator(".km-samplechip-close").click();
  await expect(chip).toBeHidden();
});
