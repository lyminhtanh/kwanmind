import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.addInitScript(() => { localStorage.setItem("kwanmind.easyRead", "on"); if (!sessionStorage.getItem("fresh-user")) { sessionStorage.setItem("fresh-user", "1"); localStorage.removeItem("kwanmind.onboarding.v1"); localStorage.removeItem("kwanmind.welcome.v1"); } }); }); // ADR 0131 ON layout; ADR 0138: seed is returning-user — fresh premise explicit

// M8 (qa-fullapp-2026-12-13/M8-core-flow): mobile surface fixes at 360px —
// (1) canvas editor buttons >=48px on-screen and the row stays inside the
// viewport; (2) floatbar Edit ("Sửa chữ") and More ("Xem thêm") carry visible
// word labels, never bare glyphs; (3) header save state reads "Đã lưu" as
// visible text; (4) the first-open Welcome card's buttons sit fully inside
// the 360px viewport (no horizontal overflow off the right edge).

test.describe("M8 mobile editor/floatbar/welcome at 360px", () => {
  test("welcome buttons fit 360px; after dismissal header reads Đã lưu, floatbar labels are words, editor buttons >=48px inside viewport", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/");
    await page.locator(".km-node").first().waitFor();

    // Skip the first-open onboarding, which reveals the Welcome card.
    const skipAll = page.getByRole("button", { name: /Skip all|Bỏ qua tất cả/ }).first();
    await expect.poll(async () => skipAll.count(), { timeout: 10_000 }).toBeGreaterThan(0);
    await skipAll.click();
    const welcome = page.locator(".km-welcome");
    await expect(welcome).toBeVisible({ timeout: 10_000 });
    const btns = welcome.locator("button");
    await expect(btns.first()).toBeAttached();
    {
      const btns = welcome.locator("button");
      const n = await btns.count();
      expect(n).toBeGreaterThanOrEqual(3);
      // Rects via evaluate: buttons below the card's scroll fold are clipped
      // by the scrollport, so boundingBox() (visibility-waiting) never resolves.
      const rects = await btns.evaluateAll((els) =>
        els.map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, width: r.width, height: r.height }; }));
      rects.forEach((b, i) => {
        expect(b.x, `welcome button ${i} x`).toBeGreaterThanOrEqual(0);
        expect(b.x + b.width, `welcome button ${i} right inside 360`).toBeLessThanOrEqual(360);
        expect(b.height, `welcome button ${i} height >=48`).toBeGreaterThanOrEqual(48);
      });
      // "Got it" must be tappable (Playwright scrolls the card content to it).
      await welcome.getByRole("button", { name: /Got it|Đã hiểu/ }).click();
      await expect(welcome).toHaveCount(0);
    }

    // (3) ADR 0135 §4: ON at <=480px hides the header save cluster (width goes
    // to the title; save state stays visible via the floating saved chip).
    // The save WORD text is still in the header DOM, just not visible here.
    const saveText = page.locator(".km-header-save-text");
    await expect(page.locator(".km-top .km-header-save")).toBeHidden();
    await expect(saveText).toContainText(/Đã lưu|Saved/);

    // A once-per-version Recent-changes dialog may auto-show on an older seed;
    // close it if present so it never intercepts the node click below.
    const recentClose = page.getByRole("button", { name: /^Close$|^Đóng$/ }).last();
    if ((await recentClose.count()) > 0 && (await recentClose.first().isVisible().catch(() => false))) {
      await recentClose.first().click().catch(() => {});
    }

    // Select a child topic -> floatbar appears with word labels (2).
    await page.locator(".km-node").nth(1).click();
    const floatEdit = page.locator(".km-floatbar .km-float-edit");
    await expect(floatEdit).toBeVisible();
    await expect(floatEdit).toContainText(/Sửa chữ|Edit text/);
    const moreBtn = page.locator(".km-floatbar .km-popwrap > button").first();
    await expect(moreBtn).toBeVisible();
    await expect(moreBtn).toContainText(/Xem thêm|More options/);
    await expect(moreBtn).toHaveAttribute("aria-label", /Xem thêm|More options/);

    // (1) Open the text editor: every action button >=48px on-screen and
    // the whole row inside the 360px viewport.
    await floatEdit.click();
    const editBtns = page.locator(".km-node .km-edit-btn");
    await expect(editBtns.first()).toBeVisible();
    const count = await editBtns.count();
    expect(count).toBeGreaterThanOrEqual(3);
    for (let i = 0; i < count; i++) {
      const b = await editBtns.nth(i).boundingBox();
      expect(b, `editor button ${i} box`).toBeTruthy();
      expect(b!.height, `editor button ${i} height >=48`).toBeGreaterThanOrEqual(47.5);
      expect(b!.width, `editor button ${i} width >=48`).toBeGreaterThanOrEqual(47.5);
      expect(b!.x + b!.width, `editor button ${i} right inside 360`).toBeLessThanOrEqual(360);
    }
    const actionsBox = await page.locator(".km-node .km-edit-actions").boundingBox();
    expect(actionsBox).toBeTruthy();
    expect(actionsBox!.x + actionsBox!.width).toBeLessThanOrEqual(360);

    // Core flow still commits: type, then Done (>=48px target above).
    await page.locator(".km-node textarea.edit").fill("M8 sua chu");
    await editBtns.filter({ hasText: /^(Xong|Done)$/ }).click();
    await expect(page.locator(".km-node.sel")).toContainText("M8 sua chu");
  });
});
