import { expect, test } from "@playwright/test";

// ADR 0140 (final audit residuals): minimap OFF right edge, onboarding yield
// under ⋯ at 390 ON, present bar one compact row.

test("minimap OFF right edge stays inside viewport at deep zoom (1440)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.easyRead", "off");
    localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
    localStorage.setItem("kwanmind.onboarding.v1", JSON.stringify({ step: "done" }));
  });
  await page.goto("/");
  await expect(page.locator("[data-km-stage]")).toBeVisible();
  await page.waitForTimeout(600);
  const zoomIn = page.locator(".km-dock button", { hasText: "Phóng to" }).first();
  for (let i = 0; i < 40 && (await page.locator("[data-km-minimap]").count()) === 0; i++) {
    await zoomIn.click(); await page.waitForTimeout(200);
  }
  const mm = page.locator("[data-km-minimap]");
  await expect(mm).toBeVisible();
  // Push deeper still (the audit failure was at deep zoom) then re-measure.
  for (let i = 0; i < 6; i++) { await zoomIn.click(); await page.waitForTimeout(150); }
  const m = await mm.evaluate((el) => { const r = el.getBoundingClientRect(); return { right: r.right, width: r.width }; });
  expect(m.right).toBeLessThanOrEqual(1440);
  expect(m.width).toBeLessThan(300);
});

test("onboarding yields under ⋯ menu at 390 ON and returns on close (clean storage, real clicks)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.easyRead", "on");
    localStorage.removeItem("kwanmind.onboarding.v1");
    localStorage.removeItem("kwanmind.welcome.v1");
  });
  await page.goto("/");
  const card = page.getByTestId("onboarding-card");
  await expect(card).toBeVisible();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await expect(page.getByTestId("onboarding-card")).toHaveCount(0);
  await expect(page.getByTestId("onboarding-bar")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(card).toBeVisible();
});

test("present bar keeps controls on one line and metadata readable", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.easyRead", "on");
    localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
    localStorage.setItem("kwanmind.onboarding.v1", JSON.stringify({ step: "done" }));
  });
  await page.goto("/");
  await page.locator(".km-node").first().waitFor();
  await page.locator("header").getByRole("button", { name: "Trình bày", exact: true }).click();
  const bar = page.locator(".km-present-bar");
  await expect(bar).toBeVisible();
  const m = await bar.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const btns = [...el.querySelectorAll(".km-present-controls button")].map((b) => {
      const br = b.getBoundingClientRect();
      return { h: br.height, top: br.top };
    });
    return { h: r.height, btns, metadataClipped: [...el.querySelectorAll<HTMLElement>(".km-present-meta > span")].some((span) => span.scrollWidth > span.clientWidth + 1 || getComputedStyle(span).textOverflow === "ellipsis") };
  });
  expect(m.h).toBeLessThanOrEqual(112);
  expect(m.metadataClipped).toBe(false);
  for (const b of m.btns) expect(b.top).toBe(m.btns[0].top);
});
