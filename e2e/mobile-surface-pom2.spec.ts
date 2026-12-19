import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.addInitScript(() => localStorage.setItem("kwanmind.easyRead", "on")); }); // ADR 0131: this spec asserts the ON layout

// PO-M2 + PO-M7 (ADR 0123): at 360px the expanded dock is ONE priority row
// (Hoàn tác / Vừa khung / Thu phóng / Ẩn thanh công cụ with word labels),
// the Trợ lý FAB is a labelled >=48px pill that never intersects the dock,
// and the Ngăn chi tiết sheet opens fully above the dock inside the viewport
// with its last actions tappable. Desktop dock behaviour is unchanged.

const shots = process.env.QA_SHOTS || null;

test.describe("PO-M2/M7 mobile surface 360px", () => {
  test("dock one priority row, no h-scroll, labelled FAB clear of dock", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/");
    // Breakpoint crossing after mount: emulation applies the 360px viewport
    // after the app's first matchMedia read, so cross once like a real resize.
    await page.setViewportSize({ width: 1000, height: 800 });
    await page.waitForTimeout(350);
    await page.setViewportSize({ width: 360, height: 740 });
    await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
    await page.locator(".km-node").first().waitFor();

    const dock = page.locator(".km-dock");
    await expect(dock).toBeVisible();
    for (const sel of [".km-dock-undo", ".km-dock-fit", ".km-dock-more"]) {
      await expect(page.locator(sel)).toBeVisible();
    }
    // PO-A3: Mobile KHÔNG có nút "Ẩn thanh công cụ" (collapse).
    await expect(page.locator(".km-dock-collapse")).toHaveCount(0);
    // PO-A4 mobile order: Undo → Fit → ⋯(Zoom/Redo) → Root (Root IN row on mobile).
    await expect(page.locator(".km-dock-redo")).toHaveCount(0);
    await expect(page.locator(".km-dock-root")).toHaveCount(1);
    const overflow = await dock.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(overflow, "dock must not scroll/clip horizontally").toBeLessThanOrEqual(1);
    const dockBox = await dock.boundingBox();
    expect(dockBox!.width).toBeLessThanOrEqual(361);
    // one row: all priority buttons share (roughly) the same vertical centre
    const centres = await page.evaluate(() =>
      [".km-dock-undo", ".km-dock-fit", ".km-dock-more"].map((s) => {
        const r = document.querySelector(s)!.getBoundingClientRect();
        return r.top + r.height / 2;
      }),
    );
    expect(Math.max(...centres) - Math.min(...centres)).toBeLessThanOrEqual(30);

    const fab = page.locator(".km-guidefab");
    await expect(fab).toBeVisible();
    await expect(fab).toContainText(/Trợ lý|Assistant/);
    const fabBox = await fab.boundingBox();
    expect(fabBox!.width).toBeGreaterThanOrEqual(48);
    expect(fabBox!.height).toBeGreaterThanOrEqual(48);
    expect(fabBox!.y + fabBox!.height, "FAB must not intersect dock").toBeLessThanOrEqual(dockBox!.y + 1);
    if (shots) await page.screenshot({ path: `${shots}/after-360-dock.png` });

    // Thu phóng popover carries the moved entries.
    await page.locator(".km-dock-more > button").click();
    await expect(page.locator(".km-zoompop")).toBeVisible();
    await expect(page.locator(".km-zoompop")).toContainText(/100%/);
    await expect(page.locator(".km-zoompop .km-dock-redo-pop")).toBeVisible();
    await expect(page.locator(".km-zoompop .km-dock-root-pop")).toBeVisible();
    await page.keyboard.press("Escape");
  });

  test("Ngăn chi tiết opens above dock, last actions tappable, FAB/floatbar yield", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/");
    await page.setViewportSize({ width: 1000, height: 800 });
    await page.waitForTimeout(350);
    await page.setViewportSize({ width: 360, height: 740 });
    await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
    await page.locator(".km-node").first().waitFor();
    await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
    await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
    const rail = page.locator(".km-rail");
    await expect(rail).toBeVisible();
    await page.waitForTimeout(350); // sheet transition
    const railBox = await rail.boundingBox();
    await expect(page.locator(".km-dockw")).toBeHidden(); // ADR 0134: sheet owns bottom edge, dock yields
    expect(railBox!.y).toBeGreaterThanOrEqual(0);
    expect(railBox!.y + railBox!.height, "panel bottom sits at viewport bottom").toBeLessThanOrEqual(741);
    await expect(page.locator(".km-guidefab")).toBeHidden();

    const toggle = page.getByTestId("rail-secondary-toggle");
    await toggle.scrollIntoViewIfNeeded();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    const due = page.locator(".km-rail").getByText("Hạn", { exact: true }).first();
    await due.scrollIntoViewIfNeeded();
    await expect(due).toBeVisible();
    const dueBox = await due.boundingBox();
    expect(dueBox!.y + dueBox!.height).toBeLessThanOrEqual(741); // ADR 0134: sheet owns bottom
    if (shots) await page.screenshot({ path: `${shots}/after-360-panel.png` });
  });

  test("desktop dock unchanged: redo + root visible, % readout present", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
    await page.locator(".km-node").first().waitFor();
    await expect(page.locator(".km-dock-redo")).toBeVisible();
    await expect(page.locator(".km-dock-root")).toBeVisible();
    await expect(page.locator(".km-dock-collapse")).toContainText(/Ẩn thanh công cụ|Hide toolbar/);
  });
});
