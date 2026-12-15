import { expect, test } from "@playwright/test";

// ADR 0066: one-tap header Easy Read shortcut with word pill; screen leaf 14px / branch 16px.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
    localStorage.removeItem("kwanmind.easyRead");
  });
});

const shortcut = (page: import("@playwright/test").Page) =>
  page.locator("header").getByTestId("easy-read-shortcut");

test("header shortcut toggles Easy Read with word pill, in Map and Outline", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const btn = shortcut(page);
  // ADR 0131: in OFF the switch lives in ⋯; the header shortcut is the ON layout.
  await expect(btn).toBeHidden();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await expect(page.getByTestId("more-easy-read-off")).toBeVisible();
  await page.getByTestId("more-easy-read-off").click();
  await expect(btn).toBeVisible();
  await expect.poll(async () => (await btn.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(48);
  await expect(btn).toHaveAttribute("aria-pressed", "true");
  await expect(btn).toContainText("Bật ✓");
  await expect(page.locator("html")).toHaveClass(/easy-read/);
  expect(await page.evaluate(() => localStorage.getItem("kwanmind.easyRead"))).toBe("on");

  // Same shortcut in Outline view.
  await page.locator("header").getByRole("button", { name: "Dàn ý" }).click();
  await expect(shortcut(page)).toBeVisible();
  await expect(shortcut(page)).toContainText("Bật ✓");
  await shortcut(page).click();
  await expect(page.locator("html")).not.toHaveClass(/easy-read/);
  await expect(shortcut(page)).toContainText("Tắt");
});

test("Hiển thị row carries the same word pill and stays in sync", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByTestId("more-easy-read-off").click(); // clean ⋯: Display lives in the full (Easy ON) menu
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await expect(page.getByRole("menuitem", { name: "Hiển thị" })).toBeVisible();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  const row = page.getByTestId("easy-read-display-toggle");
  await expect(row).toContainText("Chế độ dễ đọc");
  await expect(row).toContainText("Bật ✓");
  // Description line under the toggle says what the mode does (EU round 2).
  await expect(page.getByTestId("easy-read-desc")).toContainText("Chữ lớn hơn, nút to hơn, mỗi lúc một ngôn ngữ");
  // Interface-language switch uses full names, not VI/EN codes.
  await expect(page.getByRole("button", { name: "Ngôn ngữ giao diện: Tiếng Việt" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Ngôn ngữ giao diện: English" })).toBeVisible();
  await row.click();
  await expect(row).toContainText("Tắt");
  await row.click();
  await expect(row).toContainText("Bật ✓");
  await expect(shortcut(page)).toContainText("Bật ✓");
  await page.keyboard.press("Escape");
});

test("screen leaf measures 14px and branch 16px; Easy Read leaf floor ≥16px", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const leafNode = page.locator('.km-node[data-node-role="leaf"]').first();
  await expect(leafNode).toBeVisible();
  await expect(leafNode).toHaveCSS("font-size", "14px");
  const branchNode = page.locator('.km-node[data-node-role="branch"]').first();
  if ((await branchNode.count()) > 0) {
    await expect(branchNode).toHaveCSS("font-size", "16px");
  }
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByTestId("more-easy-read-off").click();
  await expect(leafNode).toHaveCSS("font-size", "16px");
});

test("360px: header does not overflow with the shortcut", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  // Audit B-mobile #1: Easy-Read toggle leaves the header at <=640px (in the ... menu).
  await expect(shortcut(page)).toBeHidden();
  const overflow = await page.locator("header.km-top").evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("Hiển thị has no duplicated Easy Read label", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByTestId("more-easy-read-off").click(); // clean ⋯: Display lives in the full (Easy ON) menu
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await expect(page.getByTestId("easy-read-display-toggle")).toContainText("Chế độ dễ đọc");
  // No standalone label line repeating the row text directly above it.
  const labels = page.locator(".km-lb", { hasText: /^Chế độ dễ đọc$/ });
  await expect(labels).toHaveCount(0);
});

test("narrow + Easy Read: hint shows, wide/off hides it; Lock reachable from ⋯", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  const hint = page.getByTestId("easy-more-hint");
  await expect(hint).toHaveCount(0);
  // Audit B-mobile #1: toggle via the ... menu at narrow width.
  let menuCalls = 0;
  const viaMenu = async () => {
    menuCalls += 1;
    await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
    if (menuCalls === 1) await page.getByTestId("more-easy-read-off").click();
    else await page.getByTestId("more-easy-read-on").click();
  };
  await viaMenu();
  await expect(hint).toBeVisible();
  await expect(hint).toContainText("Các nút khác nằm trong ⋯");
  // Lock is reachable from the ⋯ menu at narrow width (hint truth condition).
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  const lockItem = page.getByRole("menuitem", { name: /[Kk]hóa/ });
  await expect(lockItem).toBeVisible();
  await page.keyboard.press("Escape");
  // Off again -> hint gone.
  await viaMenu();
  await expect(hint).toHaveCount(0);
  // Wide + Easy Read on -> no hint (nothing hidden).
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByTestId("more-easy-read-off").click();
  await expect(page.locator("html")).toHaveClass(/easy-read/);
  await expect(hint).toHaveCount(0);
});
