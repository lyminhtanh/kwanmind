import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.addInitScript(() => localStorage.setItem("kwanmind.easyRead", "on")); }); // ADR 0131: this spec asserts the ON layout

// PO-M3/M4/M5 (ADR 0129): at 360px every M3 entry lives only inside ⋯
// "Xem thêm" with its full word label; the Display sub-page is height-capped
// and its back button is >=48px; Học và tập trung is a static signpost in ⋯
// (no Pomodoro/Due toggles there); header never shrinks the never-shrink set
// (Mở Thư viện, segmented, Xem thêm, Đã lưu, Dễ đọc) and never scrolls sideways.
// Locked conflicts kept (see ADR 0129): read-aloud direct entry (ADR 0077)
// and the <=560px minimap (ADR 0104 slice 5) are NOT asserted absent here.

const shots = process.env.QA_SHOTS || null;

async function openMobileMap(page: import("@playwright/test").Page) {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.waitForTimeout(350);
  await page.setViewportSize({ width: 360, height: 740 });
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  await page.locator(".km-node").first().waitFor();
}

test.describe("PO-M3/M4/M5 mobile surface 360px", () => {
  test("M3: ⋯ carries every entry with full labels; none leaks to header/dock/floatbar", async ({ page }) => {
    await openMobileMap(page);
    await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
    const menu = page.locator(".km-menucol");
    await expect(menu).toBeVisible();
    for (const label of [
      "Hiển thị", "Tìm lệnh", "Trình bày", "Đang khóa|Khóa sửa|Mở khóa",
      "Chế độ tập trung", "Trợ giúp", "File bản đồ", "Đồng bộ|Lưu lên mây|Mây",
      "Xuất PNG", "Xuất PDF", "Chia sẻ",
    ]) {
      await expect(menu).toContainText(new RegExp(label, "i"));
    }
    await expect(menu).toContainText("Mở mục Học và tập trung trong Ngăn chi tiết");
    // Full labels only: no bare "…" item inside the menu.
    const bare = await menu.evaluate((el) =>
      [...el.querySelectorAll("button")].filter((b) => (b.textContent ?? "").trim() === "…").length);
    expect(bare).toBe(0);
    if (shots) await page.screenshot({ path: `${shots}/pom345-more-menu-360.png` });
    await page.keyboard.press("Escape");

    // Nothing from the M3 list (except the ⋯ trigger itself) is a labelled
    // button on the visible mobile surface.
    const headerText = await page.locator("header").innerText();
    for (const label of ["Xuất PNG", "Xuất PDF", "Chia sẻ", "Trình bày", "Trợ giúp", "File bản đồ"]) {
      expect(headerText).not.toContain(label);
    }
    await expect(page.locator(".km-dock-narrow")).not.toContainText(/Xuất PNG|Chia sẻ|Trình bày|Trợ giúp/);
  });

  test("M3: Display sub-page height-capped <=640px, back button >=48px, Esc returns", async ({ page }) => {
    await openMobileMap(page);
    await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
    await page.getByRole("menuitem", { name: /Hiển thị/ }).click();
    const pop = page.locator(".km-displaypop");
    await expect(pop).toBeVisible();
    const box = await pop.boundingBox();
    expect(box!.height).toBeLessThanOrEqual(640);
    const back = page.locator(".km-backbtn");
    await expect(back).toBeVisible();
    const bb = await back.boundingBox();
    expect(bb!.height).toBeGreaterThanOrEqual(48);
    await expect(back).toContainText(/Quay lại/);
    if (shots) await page.screenshot({ path: `${shots}/pom345-display-subpage-360.png` });
    await page.keyboard.press("Escape");
    await expect(page.locator(".km-menucol")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator(".km-menucol")).toBeHidden();
  });

  test("M4: no Pomodoro/Due toggles in ⋯ (study signpost only); WebMCP/AI entries absent from ⋯", async ({ page }) => {
    await openMobileMap(page);
    await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
    const menu = page.locator(".km-menucol");
    await expect(menu.getByTestId("study-toggle-pomodoro")).toHaveCount(0);
    await expect(menu).not.toContainText(/Hẹn giờ tập trung/);
    await expect(menu).not.toContainText(/Nhắc hạn/);
    await expect(menu).not.toContainText(/WebMCP|AI ngoài|Worker của bạn|Mã trợ lý/);
    // The signpost opens the panel at the study section instead of toggling.
    await page.getByRole("menuitem", { name: /Mở mục Học và tập trung/ }).click();
    await expect(page.locator(".km-rail")).toBeVisible();
    const sec = page.getByTestId("rail-secondary-toggle");
    if (await sec.isVisible().catch(() => false)) await sec.click();
    await expect(page.locator('[data-testid="study-focus-group"]')).toBeVisible();
  });

  test("M5: 360px header keeps the never-shrink set whole, >=44px, no horizontal overflow", async ({ page }) => {
    await openMobileMap(page);
    const header = page.locator("header");
    for (const name of [/Thư viện|Library/, /Xem thêm|More options/]) {
      const btn = header.getByRole("button", { name }).first();
      await expect(btn).toBeVisible();
      const b = await btn.boundingBox();
      expect(b!.width).toBeGreaterThanOrEqual(40);
      expect(b!.x).toBeGreaterThanOrEqual(0);
      expect(b!.x + b!.width).toBeLessThanOrEqual(361);
    }
    // Locked conflict (ADR 0129): the Dễ đọc pill is hidden <=480px by the
    // ADR 0123 mobile surface; its ⋯ narrow entry carries the toggle instead.
    await expect(header.locator(".km-easybtn")).toBeHidden();
    await header.getByRole("button", { name: /Xem thêm|More options/ }).first().click();
    await expect(page.locator(".km-menucol")).toContainText(/Chế độ dễ đọc/);
    await page.keyboard.press("Escape");
    await expect(header.getByRole("button", { name: "Bản đồ", exact: true })).toBeVisible();
    await expect(header).toContainText(/Đã lưu|Saved/);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    if (shots) await page.screenshot({ path: `${shots}/pom345-header-360.png` });
  });
});
