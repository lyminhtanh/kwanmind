import { expect, test } from "@playwright/test";

// Floatbar auto-hide (2026-12-12 screenshot): the floatbar shows only for
// the topic just acted on. Tapping empty canvas or opening another overlay
// (⋯ menu, Thư viện, Ngăn chi tiết, bảng lệnh, context menu) hides it;
// selecting the topic again (same or another) brings it back. Selection
// semantics are unchanged: hiding the bar never deselects.

test.beforeEach(async ({ page }) => {

  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
  });
});

test("desktop: select shows floatbar, empty-canvas click hides it (selection kept), re-click shows it, switching node moves it, ⋯ menu hides and latches it", async ({ page }) => {
  await page.goto("/");
  const bar = page.locator(".km-floatbar");
  await expect(bar).toHaveCount(0);

  await page.locator('[data-node-id="2"]').click();
  await expect(bar).toBeVisible();

  // Clicking a button inside the floatbar is not "outside".
  await bar.getByRole("button", { name: "☑ Checkbox" }).click();
  await expect(bar).toBeVisible();

  // Empty canvas: bar hides, node stays selected.
  await page.locator(".km-canvas").click({ position: { x: 5, y: 5 } });
  await expect(bar).toHaveCount(0);
  await expect(page.locator('[data-node-id="2"].sel')).toHaveCount(1);

  // Re-clicking the same node re-arms the bar.
  await page.locator('[data-node-id="2"]').click();
  await expect(bar).toBeVisible();

  // Opening the ⋯ (Xem thêm) menu hides the bar, and closing it does not resurrect it.
  await page.locator(".km-morebtn").click();
  await expect(bar).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.locator(".km-popwrap .km-tbpop")).toHaveCount(0);
  await expect(bar).toHaveCount(0);

  // Selecting another node moves the bar to that node.
  await page.locator('[data-node-id="3"]').click();
  await expect(bar).toBeVisible();
  await expect(page.locator('[data-node-id="3"].sel')).toHaveCount(1);
});

test("mobile 360px: tap node shows floatbar, tap empty canvas hides it, ⋯ menu hides it, tap node again shows it", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  const bar = page.locator(".km-floatbar");
  await expect(bar).toHaveCount(0);

  const tapNode = async (id: string) => {
    await expect(page.locator(`[data-node-id="${id}"]`)).toBeVisible(); // wait fit/hydration at 360px
    let box = await page.locator(`[data-node-id="${id}"]`).boundingBox();
    for (let i = 0; !box && i < 20; i++) { await page.waitForTimeout(250); box = await page.locator(`[data-node-id="${id}"]`).boundingBox(); }
    if (!box) throw new Error(`node ${id} missing`);
    await page.evaluate(
      (a) => {
        const el = document.querySelector(`[data-node-id="${a.id}"]`) as HTMLElement;
        el.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 91, clientX: a.x, clientY: a.y, bubbles: true, pointerType: "touch" }));
        el.dispatchEvent(new PointerEvent("pointerup", { pointerId: 91, clientX: a.x, clientY: a.y, bubbles: true, pointerType: "touch" }));
      },
      { id, x: box.x + box.width / 2, y: box.y + box.height / 2 },
    );
  };

  await tapNode("2");
  await expect(bar).toBeVisible();

  // Tap empty canvas (top-left corner of the canvas element): bar hides.
  await page.evaluate(() => {
    const el = document.querySelector(".km-canvas") as HTMLElement;
    const r = el.getBoundingClientRect();
    el.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 92, clientX: r.left + 4, clientY: r.top + 4, bubbles: true, pointerType: "touch" }));
    el.dispatchEvent(new PointerEvent("pointerup", { pointerId: 92, clientX: r.left + 4, clientY: r.top + 4, bubbles: true, pointerType: "touch" }));
  });
  await expect(bar).toHaveCount(0);

  await tapNode("2");
  await expect(bar).toBeVisible();

  // Open the ⋯ (Xem thêm) menu: bar hides.
  await page.locator(".km-morebtn").click();
  await expect(bar).toHaveCount(0);
  await page.keyboard.press("Escape");

  // tapfix: rapid synthetic taps now synchronously double-tap-open the
  // editor (by design); space this re-tap past the 800ms double-tap window.
  await page.waitForTimeout(850);
  await tapNode("2");
  await expect(bar).toBeVisible();
});
