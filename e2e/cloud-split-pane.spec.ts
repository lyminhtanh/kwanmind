import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      localStorage.setItem("kwanmind.easyRead", "off") // ADR 0133: header entries visible in OFF layout; // ADR 0131: this spec asserts the ON layout
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
});

async function openCloudPanel(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "File bản đồ" }).click();
  return page.getByRole("dialog", { name: "Tệp và đồng bộ mây" });
}

test("desktop: rail + detail, footer primary follows tab, warnings stay in their tab", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const dialog = await openCloudPanel(page);
  await expect(dialog).toBeVisible();
  // Initial focus lands inside the modal.
  await expect(dialog.getByRole("button", { name: "Đóng", exact: true }).first()).toBeFocused();
  await expect(dialog).toContainText("Vietnam Through Its Three Regions");
  // File tab is default; Export lives in the card only (no footer repeat, audit C).
  await expect(dialog.locator(".km-iocard")).toContainText("File và dán JSON");
  await expect(dialog.locator(".km-iofoot").getByRole("button", { name: "Tải file JSON" })).toHaveCount(0);
  await expect(dialog.locator(".km-iocard").getByRole("button", { name: "Xuất ra ô" })).toBeVisible();
  // OPML lossy warning lives only in the OPML tab.
  await dialog.getByRole("button", { name: "Trao đổi định dạng (OPML)" }).click();
  await expect(dialog.locator(".km-iocard")).toContainText("mất checkbox, Tiến độ, icon, link chéo");
  // Share privacy hints stay in the share tab, not the footer.
  await dialog.getByRole("button", { name: "Chia sẻ và xuất bản" }).click();
  await expect(dialog.locator(".km-iocard")).toContainText("đây không phải thu hồi phía máy chủ, và link đã gửi đi không thu hồi được");
  await expect(dialog.locator(".km-iocard")).toContainText("Trang chứa toàn bộ chữ và ảnh nhúng");
  await expect(dialog.locator(".km-iofoot")).not.toContainText("đây không phải thu hồi phía máy chủ");
  // Reset stays a 2-step inline flow in the File tab.
  await dialog.getByRole("button", { name: "File và dán JSON" }).click();
  await dialog.getByRole("button", { name: /Bắt đầu lại từ bản mẫu/ }).click();
  await expect(dialog).toContainText("Thay toàn bộ Bản đồ hiện tại bằng bản mẫu?");
  await dialog.getByRole("button", { name: "Hủy", exact: true }).click();
});

test("primary export downloads a .json file named after the map; box export stays secondary", async ({ page }) => {
  const dialog = await openCloudPanel(page);
  const downloadPromise = page.waitForEvent("download");
  await dialog.locator(".km-iocard").getByRole("button", { name: "Tải file JSON" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/-\d{8}-\d{4}\.json$/);
  expect(download.suggestedFilename()).not.toBe("download.json");
  const path = await download.path();
  expect(path).toBeTruthy();
  await dialog.locator(".km-iocard").getByRole("button", { name: "Xuất ra ô" }).click();
  await expect(dialog.locator(".km-iocard textarea").first()).not.toHaveValue("");
});

test("Esc closes one layer and returns focus; backdrop click closes; dock is covered", async ({ page }) => {
  const dialog = await openCloudPanel(page);
  await expect(dialog).toBeVisible();
  const dockZ = await page.locator(".km-dockw").evaluate((el) => getComputedStyle(el).zIndex);
  const wrapZ = await page.locator(".km-helpwrap").evaluate((el) => getComputedStyle(el).zIndex);
  expect(Number(wrapZ)).toBeGreaterThan(Number(dockZ));
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.locator("header .km-morebtn")).toBeFocused(); // ADR 0133: opener is More button
  const dialog2 = await openCloudPanel(page);
  await expect(dialog2).toBeVisible();
  await page.mouse.click(5, 5); // backdrop scrim
  await expect(page.getByRole("dialog", { name: "Tệp và đồng bộ mây" })).toHaveCount(0);
});

test("mobile 390px: pill strip replaces the rail and stays tappable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const dialog = await openCloudPanel(page);
  await expect(dialog).toBeVisible();
  const rail = dialog.locator(".km-iorail");
  const box = await rail.boundingBox();
  expect(box).not.toBeNull();
  // Pill strip is a horizontal row at narrow width.
  const first = await rail.getByRole("button").first().boundingBox();
  const second = await rail.getByRole("button").nth(1).boundingBox();
  expect(first).not.toBeNull();
  expect(second).not.toBeNull();
  expect(Math.abs(first!.y - second!.y)).toBeLessThan(8);
  expect(first!.height).toBeGreaterThanOrEqual(44);
  await rail.getByRole("button", { name: "Đồng bộ mây" }).click();
  await expect(dialog.locator(".km-iocard")).toContainText("Đồng bộ mây");
});

test("header cloud button opens on the cloud card: rail current matches content, one Drive button, media warning", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.locator("header .km-morebtn").click(); await page.locator(".km-menu-wideonly[data-cloud-status]").click(); // ADR 0133: cloud entry in More menu on desktop
  const dialog = page.getByRole("dialog", { name: "Tệp và đồng bộ mây" });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".km-iocard")).toContainText("Đồng bộ mây");
  await expect(dialog.locator(".km-iorail").getByRole("button", { name: "Đồng bộ mây" })).toHaveAttribute("aria-current", "true");
  await expect(dialog.locator(".km-iorail").getByRole("button", { name: "Tạo bằng AI ngoài" })).not.toHaveAttribute("aria-current", "true");
  // Exactly one Drive-save action in the whole panel (card only, no footer repeat).
  await expect(dialog.getByRole("button", { name: "Lưu vào Google Drive của tôi" })).toHaveCount(1);
  await expect(dialog.locator(".km-iocard")).toContainText("không lên mây");
});
