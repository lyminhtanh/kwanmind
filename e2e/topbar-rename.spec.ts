import { expect, test } from "@playwright/test";

// EU v5 flow6: clicking the Bản đồ name on the topbar renames it in place
// through the same path as the Thư viện rename (Enter/blur save, Esc cancel);
// a locked map cannot be renamed and the name button carries the reason.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem("kwanmind.easyRead", "off") // ADR 0133: header entries visible in OFF layout; // ADR 0131: ON layout
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
});

const nameBtn = (page: import("@playwright/test").Page) =>
  page.locator("header").getByTestId("topbar-mapname");
const renameInput = (page: import("@playwright/test").Page) =>
  page.locator("header").getByTestId("topbar-rename-input");

test("topbar name renames in place on Enter, Esc cancels, locked blocks with reason", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await expect(nameBtn(page)).toBeVisible();
  const original = (await nameBtn(page).locator(".km-mapname-text").textContent())?.trim() ?? "";
  expect(original.length).toBeGreaterThan(0);

  // Enter saves.
  await nameBtn(page).click();
  await expect(renameInput(page)).toBeVisible();
  await expect(renameInput(page)).toHaveValue(original);
  await renameInput(page).fill("Topbar Đổi Tên");
  await renameInput(page).press("Enter");
  await expect(nameBtn(page).locator(".km-mapname-text")).toHaveText("Topbar Đổi Tên");
  await expect(nameBtn(page)).toHaveAttribute("title", "Topbar Đổi Tên");

  // Esc cancels (blur after Esc must not save).
  await nameBtn(page).click();
  await renameInput(page).fill("Không Lưu Cái Này");
  await renameInput(page).press("Escape");
  await page.locator("header").getByRole("button", { name: "Bản đồ", exact: true }).click();
  await expect(nameBtn(page).locator(".km-mapname-text")).toHaveText("Topbar Đổi Tên");

  // Blur saves.
  await nameBtn(page).click();
  await renameInput(page).fill("Blur Đã Lưu");
  await renameInput(page).blur();
  await expect(nameBtn(page).locator(".km-mapname-text")).toHaveText("Blur Đã Lưu");

  // Locked: no editor opens, reason rides on the name button.
  await page.locator("header .km-morebtn").click(); await page.getByRole("menuitem", { name: /Khóa sửa|Lock editing/ }).click(); // ADR 0133
  const lockedBtn = nameBtn(page);
  await expect(lockedBtn).toHaveAttribute("aria-disabled", "true");
  await expect(lockedBtn).toHaveAttribute("title", /đang khóa|locked/);
  await lockedBtn.click({ force: true });
  await expect(renameInput(page)).toHaveCount(0);
  await expect(lockedBtn.locator(".km-mapname-text")).toHaveText("Blur Đã Lưu");
});
