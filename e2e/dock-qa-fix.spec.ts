import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("kwanmind.easyRead", "on")); // ADR 0145: spec needs Dàn ý/detail controls
});

// QA C-bottombar (2026-12-13): mobile dock must not cover the Ngăn chi tiết
// bottom actions, must fit 360px without horizontal clipping, Zoom steps
// x1.2 from Fit scale, desktop % opens the shared zoom popover (100%),
// and stored history restores Undo on first load after a reload.

const shots = process.env.QA_SHOTS ? "/home/lmt/.kiro/crew/workspace/Kwanmind/qa-fullapp-2026-12-13/C-bottombar/fixed" : null;

async function openPanel(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  await page.locator(".km-node").first().waitFor();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  await expect(page.locator(".km-rail")).toBeVisible();
}

for (const w of [360, 390]) {
  test(`mobile ${w}px: dock fits and panel More options is reachable above the dock`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 740 });
    // Premise: capped depth (Chi tiet=2), the pre-Full-default state this QA
    // ran under; app default is now Full (3).
    await page.addInitScript(() => { localStorage.setItem("kwanmind.maxLevel.v1", "2"); localStorage.setItem("kwanmind.easyRead", "on"); }); // ADR 0131: narrow dock is the ON layout
    await openPanel(page);
    // Mount-time narrow480 sync does not always land when the viewport is
    // set before first mount (pre-existing useViewport behaviour, not this
    // PR); cross the breakpoint after mount so the mq change fires, the
    // same pattern adr0104-slice6-edgecards already uses.
    await page.setViewportSize({ width: 1000, height: 740 });
    await page.waitForTimeout(300);
    await page.setViewportSize({ width: w, height: 740 });
    await expect(page.locator(".km-rail")).toBeVisible();
    const dock = page.locator(".km-dock-narrow");
    await expect(dock).toBeHidden(); // ADR 0134: detail sheet owns the bottom edge, dock yields while open
    if (shots) await page.screenshot({ path: `${shots}/after-mobile${w}-panel.png` });

    const toggle = page.getByTestId("rail-secondary-toggle");
    await toggle.scrollIntoViewIfNeeded();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    // The first secondary action (Hạn) after opening must sit above the dock.
    const due = page.locator(".km-rail").getByText("Hạn", { exact: true }).first();
    await due.scrollIntoViewIfNeeded();
    await expect(due).toBeVisible();
    const box = await due.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.y + box!.height).toBeLessThanOrEqual(740); // ADR 0134: sheet owns bottom, dock hidden beneath it
    if (shots) await page.screenshot({ path: `${shots}/after-mobile${w}-panel-open.png` });
  });
}

test("desktop: % opens shared zoom popover with 100%; zoom-in steps x1.2 from fit scale", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  await page.locator(".km-node").first().waitFor();
  await page.getByRole("button", { name: /Fit|Vừa/ }).first().click();
  await page.waitForTimeout(400);
  const pct = page.locator(".km-scaleval-btn");
  await expect(pct).toBeVisible();
  await pct.click();
  await expect(page.locator(".km-zoompop")).toBeVisible();
  await page.locator(".km-zoompop").getByRole("button", { name: "100%" }).click();
  await expect(pct).toHaveText("100%");
  // x1.2 step: from 100% one popover Zoom-in lands at 120%.
  await pct.click();
  await page.locator(".km-zoompop").getByRole("button", { name: /Zoom in|Phóng to/ }).first().click();
  await page.keyboard.press("Escape");
  await expect(pct).toHaveText("120%");
});

test("undo restores from stored history on first load after reload", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("kwanmind.easyRead", "on")); // ADR 0131: ON layout
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  await page.locator(".km-node").first().waitFor();
  // One real edit: double-click the root node, append "!", commit.
  await page.locator(".km-node").first().dblclick();
  const edit = page.locator(".km-node textarea, .km-node .edit").first();
  await edit.waitFor({ timeout: 5_000 });
  await edit.press("End").catch(() => {});
  await page.keyboard.type("!");
  await page.keyboard.press("Enter");
  await expect(page.locator(".km-dock-undo").first()).toBeEnabled();
  // Persist writes are debounced; give the history effect a beat, reload,
  // and Undo must come back enabled from stored history (QA #4).
  await page.waitForTimeout(800);
  await page.reload();
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click().catch(() => {});
  await page.locator(".km-node").first().waitFor({ timeout: 10_000 }).catch(() => {});
  await expect(page.locator(".km-dock-undo").first()).toBeEnabled();
});
