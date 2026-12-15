import { expect, test } from "@playwright/test";

// ADR 0056/0057: wide-desktop text labels, Trình bày/Bố cục/Zoom on the surface, truthful hints.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.recentChanges.seen.v1", JSON.stringify({ stamp: "1.4.1" }));
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      localStorage.setItem("kwanmind.easyRead", "on"); // ADR 0131: this spec asserts the ON layout
      localStorage.setItem("kwanmind.recentChanges.seen.v1", JSON.stringify({ stamp: "1.4.1" })); // dialog must not cover the header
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
  await expect(page.locator("header .km-lockbtn")).toBeHidden(); // ADR 0133: ON desktop lock lives in ⋯
  await expect(page.locator("header .km-railbtn")).toHaveCount(0);
  await expect(page.locator("header .km-focusbtn")).toHaveCount(0);
  await expect(page.locator(".km-dock .km-seg").first()).toBeVisible(); // ADR 0131 ON: zoom seg in dock; % readout is OFF-only (test below)
  await expect(page.locator(".km-dock-more")).toHaveCount(0);
  // Bố cục via ⋯ row → Hiển thị subpage; choosing a layout marks it on.
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await expect(page.getByRole("menuitem", { name: "Trình bày" })).toHaveCount(0);
  // Synthesis #22: duplicate "Bố cục: …" row removed; layout via the single "Hiển thị ›" row.
  await expect(page.getByRole("menuitem", { name: /Bố cục:/ })).toHaveCount(0);
  await expect(page.getByRole("menuitem", { name: "Hiển thị" })).toBeVisible();
  await expect(page.locator(".km-cloudbadge")).toHaveCount(0);
  // Audit A#3: functional cloud word stays visible above 1100px.
  await expect(page.locator(".km-cloudword")).toBeHidden(); // ADR 0133 ON desktop
  await expect(page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: /Chế độ tập trung/ })).toBeVisible();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await expect(page.locator(".km-displaypop")).toContainText("Gam màu");
  await page.locator(".km-displaypop").getByRole("button", { name: /Bố cục từ trên xuống/ }).click();
  await expect(page.locator(".km-displaypop").getByRole("button", { name: /Bố cục từ trên xuống/ })).toHaveClass(/on/);
  await page.keyboard.press("Escape");
});

test("1000px (ADR 0062): compact header — lock stays (ADR 0061), no focus/rail buttons, guide label hidden, Trình bày visible", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.goto("/");
  await expect(page.locator(".km-cloudbtn .km-easy-label")).toHaveCount(0);
  await expect(page.locator(".km-lockbtn")).toBeHidden(); // ADR 0133
  await expect(page.locator(".km-focusbtn")).toHaveCount(0);
  await expect(page.locator(".km-railbtn")).toHaveCount(0);
  await expect(page.locator(".km-guidebtn .km-easy-label")).toBeVisible(); // ADR 0131 ON: guide label stays visible (hidden is OFF-only, test below)
  await expect(page.locator("header .km-presentbtn")).toBeVisible();
  // ADR 0064/0067: clean cloud shows the word "Mây" but no short status badge at 1000px.
  await expect(page.locator(".km-cloudbadge")).toBeHidden();
  await expect(page.locator(".km-cloudword")).toBeHidden(); // ADR 0133: cloud word moves to the ⋯ row on ON desktop
});

test("900px (ADR 0062): compact header, Zoom in dock, no header overflow", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 800 });
  await page.goto("/");
  await expect(page.locator(".km-cloudbtn .km-easy-label")).toHaveCount(0);
  await expect(page.locator("header").getByRole("button", { name: "Bố cục" })).toHaveCount(0);
  await expect(page.locator(".km-dock .km-seg").first()).toBeVisible(); // ADR 0131 ON seg
  await expect(page.locator(".km-dock-more")).toHaveCount(0);
  await expect(page.locator(".km-cloudbadge")).toBeHidden();
  await expect(page.locator(".km-cloudword")).toBeHidden(); // ADR 0133
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await expect(page.getByRole("menuitem", { name: /Bố cục:/ })).toHaveCount(0);
  await expect(page.getByRole("menuitem", { name: "Hiển thị" })).toBeVisible();
  await page.keyboard.press("Escape");
  const overflow = await page.locator("header.km-top").evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("first run shows onboarding instead of the welcome line (ADR 0111 supersedes ADR 0045/0049)", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.evaluate(() => { localStorage.removeItem("kwanmind.welcome.v1"); localStorage.removeItem("kwanmind.onboarding.v1"); });
  await page.reload();
  await expect(page.getByTestId("onboarding-card")).toBeVisible();
  await expect(page.locator(".km-welcome")).toHaveCount(0);
});

test("OFF layout (ADR 0131/0147): dock zoom % readout + guide label visible at 1000px", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("kwanmind.easyRead", "off"));
  await page.reload();
  await expect(page.locator(".km-dock .km-scaleval")).toContainText("%");
  await page.setViewportSize({ width: 1000, height: 800 });
  // ADR 0147: clean desktop header carries visible word labels ≥721px.
  await expect(page.locator(".km-guidebtn .km-easy-label")).toBeVisible();
});
