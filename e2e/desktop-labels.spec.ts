import { expect, test } from "@playwright/test";

// ADR 0056/0057: wide-desktop text labels, Trình bày/Bố cục/Zoom on the surface, truthful hints.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
});

test("wide desktop (ADR 0062): Trình bày on header, Bố cục in ⋯→Hiển thị, Zoom in dock with %, cloud icon-only with aria-label", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await expect(page.locator("header .km-presentbtn")).toBeVisible();
  await expect(page.locator("header .km-presentbtn")).toHaveText("Trình bày");
  await expect(page.locator("header").getByRole("button", { name: "Bố cục" })).toHaveCount(0);
  await expect(page.locator(".km-brand")).toHaveCount(0);
  await expect(page.locator(".km-cloudbtn .km-easy-label")).toHaveCount(0);
  await expect(page.locator(".km-cloudbtn")).toHaveAttribute("aria-label", /.+/);
  await expect(page.locator("header .km-lockbtn")).toBeVisible();
  await expect(page.locator("header .km-railbtn")).toHaveCount(0);
  await expect(page.locator("header .km-focusbtn")).toHaveCount(0);
  await expect(page.locator(".km-dock .km-scaleval")).toContainText("%");
  await expect(page.locator(".km-dock-more")).toHaveCount(0);
  // Bố cục via ⋯ row → Hiển thị subpage; choosing a layout marks it on.
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await expect(page.getByRole("menuitem", { name: "Trình bày" })).toHaveCount(0);
  const layoutRow = page.getByRole("menuitem", { name: /Bố cục:/ });
  await expect(layoutRow).toBeVisible();
  // ADR 0064: bold label left, muted value right-aligned, exactly one chevron.
  await expect(layoutRow.locator(".km-layoutname")).toHaveText("Bố cục");
  await expect(layoutRow.locator(".km-layoutvalue")).toBeVisible();
  await expect(layoutRow).toContainText("›");
  expect((await layoutRow.innerText()).split("›")).toHaveLength(2);
  const layoutBox = await layoutRow.boundingBox();
  const valueBox = await layoutRow.locator(".km-layoutvalue").boundingBox();
  if (!layoutBox || !valueBox) throw new Error("layout row boxes missing");
  expect(valueBox.x).toBeGreaterThan(layoutBox.x + layoutBox.width / 2);
  await expect(page.locator(".km-cloudbadge")).toHaveCount(0);
  // ADR 0067: above 1100px the functional cloud word is hidden again.
  await expect(page.locator(".km-cloudword")).toBeHidden();
  await expect(page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: /Chế độ tập trung/ })).toBeVisible();
  await page.getByRole("menuitem", { name: /Bố cục:/ }).click();
  await expect(page.locator(".km-displaypop")).toContainText("Gam màu");
  await page.locator(".km-displaypop").getByRole("button", { name: /Bố cục từ trên xuống/ }).click();
  await expect(page.locator(".km-displaypop").getByRole("button", { name: /Bố cục từ trên xuống/ })).toHaveClass(/on/);
  await page.keyboard.press("Escape");
});

test("1000px (ADR 0062): compact header — lock stays (ADR 0061), no focus/rail buttons, guide label hidden, Trình bày visible", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.goto("/");
  await expect(page.locator(".km-cloudbtn .km-easy-label")).toHaveCount(0);
  await expect(page.locator(".km-lockbtn")).toBeVisible();
  await expect(page.locator(".km-focusbtn")).toHaveCount(0);
  await expect(page.locator(".km-railbtn")).toHaveCount(0);
  await expect(page.locator(".km-guidebtn .km-easy-label")).toBeHidden();
  await expect(page.locator("header .km-presentbtn")).toBeVisible();
  // ADR 0064/0067: clean cloud shows the word "Mây" but no short status badge at 1000px.
  await expect(page.locator(".km-cloudbadge")).toBeHidden();
  await expect(page.locator(".km-cloudword")).toBeVisible();
  await expect(page.locator(".km-cloudword")).toHaveText("Mây");
});

test("900px (ADR 0062): compact header, Zoom in dock, no header overflow", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 800 });
  await page.goto("/");
  await expect(page.locator(".km-cloudbtn .km-easy-label")).toHaveCount(0);
  await expect(page.locator("header").getByRole("button", { name: "Bố cục" })).toHaveCount(0);
  await expect(page.locator(".km-dock .km-scaleval")).toContainText("%");
  await expect(page.locator(".km-dock-more")).toHaveCount(0);
  await expect(page.locator(".km-cloudbadge")).toBeHidden();
  await expect(page.locator(".km-cloudword")).toBeVisible();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  const layoutRow900 = page.getByRole("menuitem", { name: /Bố cục:/ });
  await expect(layoutRow900.locator(".km-layoutname")).toHaveText("Bố cục");
  await expect(layoutRow900.locator(".km-layoutvalue")).toBeVisible();
  await page.keyboard.press("Escape");
  const overflow = await page.locator("header.km-top").evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("welcome line tells the truth about double-click (ADR 0057)", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.evaluate(() => localStorage.removeItem("kwanmind.welcome.v1"));
  await page.reload();
  const welcome = page.locator(".km-welcome");
  await expect(welcome).toBeVisible();
  await expect(welcome).toContainText("Nhấp đúp vào chữ để sửa");
  await expect(welcome).toContainText("Nhấp đúp chỗ trống để thêm ý");
  await expect(welcome).not.toContainText("Bấm vào ô chữ để sửa");
});
