import { expect, test } from "@playwright/test";

const OUT = "docs/audits/grill2-library-2026-12-15";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
    localStorage.removeItem("kwanmind.easyRead"); // Easy Read OFF = clean mode
    localStorage.setItem("kwanmind.recentChanges.seen.v1", JSON.stringify({ stamp: "1.4.1" }));
    const hintIds = ["child", "auto", "topdown", "balanced", "radial", "free", "edit", "crosslink", "outline", "level", "lock", "longpress", "doubletap", "grip"];
    localStorage.setItem("kwanmind.hints.v1", JSON.stringify(Object.fromEntries(hintIds.map((id) => [id, { n: 99, off: true }]))));
  });
});

async function openLibrary(page: import("@playwright/test").Page) {
  await expect(page.locator("[data-km-stage]")).toBeVisible();
  await page.waitForTimeout(600);
  const rc = page.getByTestId("recent-changes-dialog");
  if (await rc.isVisible().catch(() => false)) await rc.getByRole("button", { name: "Đóng" }).first().click().catch(() => undefined);
  await page.waitForTimeout(300);
  const btn = page.locator("header").getByRole("button", { name: /Thư viện/ }).first();
  for (let i = 0; i < 6 && (await page.locator(".km-libdrawer").count()) === 0; i++) {
    await btn.click().catch(() => undefined);
    await page.waitForTimeout(400);
  }
  await expect(page.locator(".km-libdrawer")).toBeVisible();
}

test("grill2 clean library: folder create/rename/delete/move available (desktop)", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await openLibrary(page);
  await expect(page.locator(".km-libdrawer-clean")).toBeVisible();
  const addFolder = page.getByRole("button", { name: "＋ Thư mục" });
  await expect(addFolder).toBeVisible();
  await addFolder.click();
  await page.waitForTimeout(400);
  // New folder enters rename editing; confirming creates it.
  await page.locator(".km-libfolder input[type='text']").first().fill("Hồ sơ A");
  await page.locator(".km-libfolder input[type='text']").first().press("Enter");
  await page.waitForTimeout(300);
  await expect(page.locator(".km-libfoldername", { hasText: "Hồ sơ A" })).toBeVisible();
  await page.screenshot({ path: `${OUT}/desktop-library-clean-folders.png` });
  // Move a map into the folder via the entry ⋯ menu (clean mode).
  await page.locator(".km-outline-item", { hasText: "Vietnam Through Its Three Regions" }).locator(".km-libmore").first().click();
  await page.getByRole("menuitem", { name: "Chuyển vào thư mục" }).click();
  await page.getByRole("menuitem", { name: /Hồ sơ A/ }).click();
  await page.waitForTimeout(300);
  // Folder ⋯ menu offers rename + delete in clean mode.
  const folderMore = page.locator(".km-libfolder .km-libmore").first();
  await folderMore.click();
  await expect(page.getByRole("menuitem", { name: "Đổi tên" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: /Xoá thư mục/ })).toBeVisible();
  await page.screenshot({ path: `${OUT}/desktop-library-clean-folder-menu.png` });
  // Trash/sort stay hidden in clean mode.
  await expect(page.locator("[data-trash-toggle]")).toHaveCount(0);
});

test("grill2 clean library folders on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await openLibrary(page);
  await expect(page.getByRole("button", { name: "＋ Thư mục" })).toBeVisible();
  await page.screenshot({ path: `${OUT}/mobile-library-clean-folders.png` });
});
