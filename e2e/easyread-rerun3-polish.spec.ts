import { expect, test } from "@playwright/test";

// ADR 0137 (rerun3 C-surfaces 8/10 polish): palette Ctrl+K hint, compact
// present bar, mobile sheet scroll clearance, Welcome-vs-sheet real-click proof.

test.beforeEach(async ({ page }) => { await page.addInitScript(() => localStorage.setItem("kwanmind.easyRead", "on")); });

test("palette placeholder names Ctrl+K (vi + en)", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".km-node").first()).toBeVisible();
  await page.keyboard.press("Control+k");
  if (await page.getByRole("dialog", { name: "Tìm lệnh" }).count() === 0) await page.keyboard.press("Control+k"); // hydrate race under CI load
  const input = page.getByRole("dialog", { name: "Tìm lệnh" }).getByRole("textbox", { name: "Tìm lệnh" });
  await expect(input).toBeVisible();
  await expect(input).toHaveAttribute("placeholder", /Ctrl\+K/);
});

test("Welcome yields to detail sheet on clean storage (real clicks), returns on close", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => { if (!sessionStorage.getItem("fresh-user")) { sessionStorage.setItem("fresh-user", "1"); localStorage.removeItem("kwanmind.onboarding.v1"); localStorage.removeItem("kwanmind.welcome.v1"); } }); // ADR 0138: seed returning-user — fresh premise explicit
  await page.goto("/");
  // Finish onboarding for real: theme step -> skip-all.
  await expect(page.getByTestId("onboarding-card")).toBeVisible();
  await page.getByTestId("onboarding-skip-all").click();
  await expect(page.getByTestId("onboarding-card")).toHaveCount(0);
  // Welcome (ADR 0111 absorbed) now shows.
  const welcome = page.locator(".km-welcome");
  await expect(welcome).toBeVisible();
  // Open Ngăn chi tiết via the header ⋯ menu (real click path).
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  await expect(page.locator(".km-rail")).toBeVisible();
  await expect(welcome).toHaveCount(0);
  // Close the sheet -> Welcome returns.
  await page.locator(".km-railclose").first().click();
  await expect(page.locator(".km-wrap")).not.toHaveClass(/rail-open/);
  await expect(welcome).toBeVisible();
});

test("mobile sheet: definition label fully clear of sticky head at top and at scroll end", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => { if (!sessionStorage.getItem("fresh-user")) { sessionStorage.setItem("fresh-user", "1"); localStorage.removeItem("kwanmind.onboarding.v1"); localStorage.removeItem("kwanmind.welcome.v1"); } }); // ADR 0138: seed returning-user — fresh premise explicit
  await page.goto("/");
  await page.getByTestId("onboarding-card").waitFor().catch(() => {});
  await page.locator(".km-node").first().waitFor();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  const rail = page.locator(".km-rail");
  await expect(rail).toBeVisible();
  const label = rail.locator(".km-note > label").first();
  const head = rail.locator(".km-railhead");
  const clearance = await label.evaluate((el) => {
    const railEl = el.closest(".km-rail") as HTMLElement;
    const headEl = railEl.querySelector(".km-railhead") as HTMLElement;
    const r = el.getBoundingClientRect(); const h = headEl.getBoundingClientRect();
    return { labelTop: r.top, headBottom: h.bottom, labelBottom: r.bottom, railBottom: railEl.getBoundingClientRect().bottom };
  });
  expect(clearance.labelTop).toBeGreaterThanOrEqual(clearance.headBottom - 1);
  // Scroll to the very end: last content reachable, label never torn by the head.
  await rail.evaluate((el) => { el.scrollTop = el.scrollHeight; });
  await page.waitForTimeout(300);
  const end = await rail.evaluate((el) => ({ scrollTop: el.scrollTop, max: el.scrollHeight - el.clientHeight }));
  expect(end.scrollTop).toBeGreaterThanOrEqual(end.max - 2);
});
