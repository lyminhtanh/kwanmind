import { expect, test } from "@playwright/test";

// ADR 0077/0086: theme picker on the header; read-aloud entry in the ⋯ menu.
test("header gam màu button opens a picker menu instead of cycling", async ({ page }) => {
  // ADR 0111: first run shows onboarding instead of the welcome line, so
  // seed onboarding done — there is no "Đã hiểu" button to dismiss anymore
  // (an unbounded click().catch() here would burn the whole test timeout).
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.onboarding.v1", JSON.stringify({
      v: 1,
      state: { v: 1, step: "done", completed: ["theme", "stylesheet", "sample", "firstMap"], skipped: [], themeChoice: null, stylesheetChoice: null, sampleViewed: false, sampleDismissed: false, firstMapStarted: false, history: ["done"], error: null, lang: "vi" },
    }));
    localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      localStorage.setItem("kwanmind.easyRead", "on") // ADR 0133: ON narrow keeps theme toggle in header // ADR 0133: header entries visible in OFF layout; // ADR 0131: this spec asserts the ON layout
  });
  await page.setViewportSize({ width: 700, height: 800 }); // ADR 0133: theme toggle stays in header at narrow widths
  await page.goto("/");
  const btn = page.locator("header").getByTestId("theme-quick-toggle");
  await expect(btn).toBeVisible();
  await expect(btn).toHaveAttribute("aria-label", /Gam màu/);
  const before = await btn.getAttribute("aria-label");
  await btn.click();
  await expect(page.getByRole("menu", { name: "Chọn gam màu" })).toBeVisible();
  await expect(btn).toHaveAttribute("aria-label", before ?? "");
  await expect(page.getByTestId("theme-pick-auto")).toBeVisible();
  await expect(page.getByTestId("theme-pick-light")).toBeVisible();
  await expect(page.getByTestId("theme-pick-dark")).toBeVisible();
  await expect(page.getByTestId("theme-pick-contrast")).toHaveCount(0);
  // Picking a mode applies it and closes the menu.
  await page.getByTestId("theme-pick-dark").click();
  await expect(page.getByRole("menu", { name: "Chọn gam màu" })).toBeHidden();
  await expect(btn).toHaveAttribute("aria-label", /Gam màu: Tối/);
  await btn.click();
  await expect(page.getByTestId("theme-pick-dark")).toHaveAttribute("aria-checked", "true");
  await expect(page.getByTestId("theme-pick-light")).toHaveAttribute("aria-checked", "false");
});

test("⋯ menu carries a direct read-aloud entry", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("kwanmind.easyRead", "on"));
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await expect(page.getByTestId("more-read-aloud")).toContainText("Đọc to Chủ đề đang chọn");
  // EU v4 round 7: row shows its on/off state like the side-panel row above it.
  await expect(page.getByTestId("more-read-aloud")).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByTestId("more-read-aloud")).toContainText("Tắt");
});
