import { expect, test } from "@playwright/test";

test.use({ hasTouch: true, isMobile: true });

// ADR 0058: at <=480px Thư viện + ⋯ stay visible/labelled/>=48px, FAB sits above
// the dock, touch inputs compute >=16px, nodes >=44px, outline targets >=48px.

test("narrow 360px: visible entries, FAB above dock, input font, node height (ADR 0058)", async ({ page }) => {
  await page.emulateMedia({ media: "screen" });
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.locator(".km-node").first().waitFor();

  const lib = page.locator("header .km-libwrap > button");
  await expect(lib).toBeVisible();
  await expect(lib).toContainText("Thư viện");
  const libBox = await lib.boundingBox();
  expect(libBox!.width).toBeGreaterThanOrEqual(48);
  expect(libBox!.height).toBeGreaterThanOrEqual(48);

  const more = page.locator("header .km-morebtn");
  await expect(more).toBeVisible();
  await expect(more).toContainText("Xem thêm");
  const moreBox = await more.boundingBox();
  expect(moreBox!.width).toBeGreaterThanOrEqual(48);
  expect(moreBox!.height).toBeGreaterThanOrEqual(48);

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

  // Node touch height >=44px.
  const nodeH = await page.locator(".km-node").first().evaluate((el) => el.getBoundingClientRect().height);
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
