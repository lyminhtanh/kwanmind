import { expect, test } from "@playwright/test";

// QA D-panel E1/E2 (2026-12-13): panel breadcrumb ancestors must select that
// Chủ đề (canvas + panel follow, panel stays open); a single-language Bản đồ
// still gets the EN|VI segmented control for Định nghĩa, and each language's
// text persists across panel close/reopen and reload.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem("kwanmind.easyRead", "on"); // ADR 0131: ON layout
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
});

async function openRail(page: import("@playwright/test").Page) {
  const rail = page.locator(".km-rail");
  // ADR 0138 §4: rail open-state restores after a deferred tick, so a single
  // menu toggle can land on the wrong side of the restored state. Toggle at
  // most twice, checking visibility between attempts; final assert unchanged.
  for (let attempt = 0; attempt < 3; attempt++) {
    if (await rail.isVisible().catch(() => false)) break;
    await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
    await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
    await page.waitForTimeout(300);
  }
  await expect(rail).toBeVisible();
  return rail;
}

test("E1: clicking a panel breadcrumb ancestor selects it and keeps the panel on it", async ({ page }) => {
  await page.goto("/");
  const rail = await openRail(page);
  await page.getByTestId("rail-outline-toggle").click();
  await rail.locator(".km-outline-item").nth(1).click();
  const crumbs = rail.locator(".km-railcrumbs");
  await expect(crumbs).toContainText("›");
  const ancestor = (await page.getByTestId("rail-crumb").first().textContent() ?? "").trim();
  expect(ancestor.length).toBeGreaterThan(0);
  await page.getByTestId("rail-crumb").first().click();
  await expect(rail).toBeVisible();
  await expect(crumbs.locator('[aria-current="true"]')).toContainText(ancestor);
  await expect(page.getByTestId("rail-crumb")).toHaveCount(0);
});

test("E2: single-language map still offers EN|VI definition switching, persisted", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Thư viện" }).click();
  await page.getByRole("button", { name: "＋ Bản đồ mới" }).click();
  await expect(page.locator('[data-node-id="1"]')).toContainText("Ý mới");
  const rail = await openRail(page);
  const def = rail.locator("textarea").first();
  const enBtn = rail.getByRole("button", { name: "EN", exact: true });
  const viBtn = rail.getByRole("button", { name: "VI", exact: true });
  await expect(enBtn).toBeVisible();
  await expect(viBtn).toBeVisible();
  await enBtn.click();
  await def.fill("Alpha definition EN");
  await def.blur();
  await viBtn.click();
  await def.fill("Định nghĩa Alpha VI");
  await def.blur();
  await enBtn.click();
  await expect(def).toHaveValue("Alpha definition EN");
  await viBtn.click();
  await expect(def).toHaveValue("Định nghĩa Alpha VI");
  // Persist across reload + panel reopen (localStorage-backed Bản đồ).
  await page.reload();
  const rail2 = await openRail(page);
  const def2 = rail2.locator("textarea").first();
  await rail2.getByRole("button", { name: "VI", exact: true }).click();
  await expect(def2).toHaveValue("Định nghĩa Alpha VI");
  await rail2.getByRole("button", { name: "EN", exact: true }).click();
  await expect(def2).toHaveValue("Alpha definition EN");
});
