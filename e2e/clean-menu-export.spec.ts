import { expect, test } from "@playwright/test";

// Clean-mode More menu (Easy Read OFF): Share / Export / Easy-read toggle /
// Present / Theme / lock row / cloud row (grill2-chrome 2026-12-15: header
// cloud+lock move into the menu; theme opens the picker modal). Export
// opens a dialog gathering every export action.
// Easy Read ON: full menu, toggle in the same fixed slot (3rd menu item).
const OUT = "docs/audits/clean-menu-2026-12-15";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen-2")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      sessionStorage.setItem("seeded-welcome-seen-2", "1");
    }
    localStorage.removeItem("kwanmind.easyRead");
  });
});

const openMore = async (page: import("@playwright/test").Page) => {
  const rc = page.getByTestId("recent-changes-dialog");
  if (await rc.isVisible().catch(() => false)) await rc.getByRole("button", { name: "Đóng" }).first().click().catch(() => undefined);
  const btn = page.locator("header").getByRole("button", { name: "Xem thêm" });
  for (let i = 0; i < 6 && (await page.locator(".km-menucol").count()) === 0; i++) {
    await btn.click().catch(() => undefined);
    await page.waitForTimeout(400);
  }
};

test("clean More menu has Share/Export/Easy/Present/Theme/lock/cloud (locked contents incl. Present row, ADR 0145); Export dialog lists all actions", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await openMore(page);
  const items = page.locator(".km-menucol [role='menuitem']");
  await expect(items).toHaveCount(7);
  await expect(items.nth(0)).toContainText("Chia sẻ");
  await expect(items.nth(1)).toContainText("Xuất");
  await expect(items.nth(2)).toContainText("Chế độ dễ đọc");
  await expect(items.nth(2)).toContainText("Tắt");
  await expect(items.nth(3)).toContainText("Trình bày");
  await expect(items.nth(4)).toContainText("Chủ đề");
  await expect(items.nth(5)).toContainText(/Khóa sửa|Mở khóa/);
  await expect(items.nth(6)).toContainText("Mây");
  await page.screenshot({ path: `${OUT}/desktop-clean-more.png` });
  await page.getByTestId("more-clean-theme").click();
  await expect(page.getByTestId("theme-picker-modal")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("theme-picker-modal")).toBeHidden();
  await openMore(page);

  await page.getByTestId("more-export").click();
  const dialog = page.getByTestId("export-dialog");
  await expect(dialog).toBeVisible();
  for (const id of ["export-png", "export-pdf", "export-opml", "export-map-file", "export-share-page", "export-publish-page"]) {
    await expect(page.getByTestId(id)).toBeVisible();
  }
  await page.screenshot({ path: `${OUT}/desktop-export-dialog.png` });
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("mobile clean menu + export bottom sheet; Easy ON toggle sits in same slot", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await openMore(page);
  // ≤480px: header Trình bày is hidden, so ⋯ keeps its Present row (ADR 0147) → 7 items.
  await expect(page.locator(".km-menucol [role='menuitem']")).toHaveCount(7);
  await page.screenshot({ path: `${OUT}/mobile-clean-more.png` });
  await page.getByTestId("more-export").click();
  await expect(page.getByTestId("export-dialog")).toBeVisible();
  const box = await page.getByTestId("export-dialog").boundingBox();
  expect(box).not.toBeNull();
  if (box) expect(box.y + box.height).toBeGreaterThan(844 - 60);
  await page.screenshot({ path: `${OUT}/mobile-export-dialog.png` });
  await page.keyboard.press("Escape");

  await openMore(page);
  await page.getByTestId("more-easy-read-off").click();
  await expect(page.locator("html")).toHaveClass(/easy-read/);
  await openMore(page);
  const onToggle = page.getByTestId("more-easy-read-on");
  await expect(onToggle).toBeVisible();
  await expect(onToggle).toContainText("Bật ✓");
  await page.screenshot({ path: `${OUT}/mobile-easy-more.png` });
});
