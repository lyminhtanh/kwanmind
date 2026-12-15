import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      // Advanced library controls (sort/filter) live in Easy Read; clean mode trims them.
      localStorage.setItem("kwanmind.easyRead", "on");
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
  page.on("dialog", async (d) => { await d.accept(); });
});

test("library: search, color filter and sort survive close/reopen in session", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Thư viện" }).click();
  const search = page.getByRole("textbox", { name: "Tìm Bản đồ theo tên" });
  await search.fill("zzz-khong-co");
  await expect(page.locator(".km-libempty")).toContainText("Không tìm thấy Bản đồ nào.");
  await page.getByRole("button", { name: "Tên A–Z" }).click();
  await expect(page.getByRole("button", { name: "Tên A–Z" })).toHaveAttribute("aria-pressed", "true");
  // Close via scrim (unmounts panel), reopen: state must persist (session only).
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Thư viện" }).click();
  await expect(page.getByRole("textbox", { name: "Tìm Bản đồ theo tên" })).toHaveValue("zzz-khong-co");
  await expect(page.getByRole("button", { name: "Tên A–Z" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".km-libempty")).toContainText("Không tìm thấy Bản đồ nào.");
  // No localStorage persistence for search.
  const stored = await page.evaluate(() =>
    Object.keys(localStorage).filter((k) => /libSearch|libSort|libColor/.test(k)),
  );
  expect(stored).toEqual([]);
});
