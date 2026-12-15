import { expect, test } from "@playwright/test";

// Returning user: the first-open welcome line (ADR 0049) suppresses smart
// hints until resolved (same seed as mindmap.spec.ts).
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("kwanmind.easyRead", "on")); // ADR 0145: spec needs Dàn ý/detail controls

  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
});

// ADR 0053: blocked buttons stay visible, focusable, and carry their reason.
test("outline structural buttons stay visible and dimmed with a reason while filtering", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý" }).click();
  await page.getByRole("button", { name: "Chỉ việc chưa xong" }).click();
  const row = page.locator(".km-ol li").filter({ hasText: /./ }).first();
  await row.locator(".ot").first().click();
  const addChild = page.locator(".km-ol-btn").filter({ hasText: "Con" }).first();
  await expect(addChild).toBeVisible();
  await expect(addChild).toHaveAttribute("aria-disabled", "true");
  await expect(addChild).toHaveAttribute("title", /tắt lọc|turn off the filter/i);
  await addChild.click({ force: true });
  await expect(page.locator(".km-ol-blockednote")).toBeVisible();
});

test("grip carries the reorder tooltip with the undo reassurance", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý" }).click();
  const grip = page.locator(".km-ol-grip").first();
  await expect(grip).toBeVisible();
  await expect(grip).toHaveAttribute("title", /Kéo dấu|Drag the/);
  await expect(grip).toHaveAttribute("title", /Hoàn tác|undo/i);
});

test("desktop (pointer:fine) never offers the long-press hint; right-click still opens actions (ADR 0057)", async ({ page }) => {
  await page.goto("/");
  const node = page.locator('[data-node-id="2"]');
  await node.click();
  // Touch hints are suppressed on fine pointers — no long-press chip on desktop.
  await page.waitForTimeout(600);
  await expect(page.locator(".km-smartchip")).toHaveCount(0);
  await node.click({ button: "right" });
  await expect(page.locator("[data-ctxmenu]")).toBeVisible();
});
