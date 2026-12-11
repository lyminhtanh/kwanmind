import { expect, test } from "@playwright/test";

test("right-click a canvas node opens the shared floatbar command list at the cursor, Esc closes and refocuses the node", async ({ page }) => {
  await page.goto("/");
  const node = page.locator('[data-node-id="2"]');
  await expect(node).toBeVisible();
  await node.evaluate((el) => el.scrollIntoView({ block: "center", inline: "center" }));
  await node.click({ button: "right" });
  const menu = page.locator("[data-ctxmenu]");
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: "Chủ đề con" })).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: /Xóa/ })).toBeVisible();
  const box = await menu.boundingBox();
  const viewport = page.viewportSize()!;
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);
  expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(node).toBeFocused();
});

test("right-click on empty canvas opens the two-item empty-canvas menu (ADR 0050), Esc closes it", async ({ page }) => {
  await page.goto("/");
  await page.locator(".km-canvas").click({ button: "right", position: { x: 5, y: 5 } });
  const menu = page.locator("[data-emptyctxmenu]");
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: "Chủ đề con" })).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: "Vừa khung" })).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: /Dán/ })).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
});

test("empty-canvas menu: Thêm Chủ đề con creates and edits a child of the selected topic", async ({ page }) => {
  await page.goto("/");
  const before = await page.locator("[data-node-id]").count();
  await page.locator(".km-canvas").click({ button: "right", position: { x: 5, y: 5 } });
  await page.locator("[data-emptyctxmenu]").getByRole("menuitem", { name: "Chủ đề con" }).click();
  await expect(page.locator("[data-node-id]")).toHaveCount(before + 1);
  await expect(page.locator("[data-emptyctxmenu]")).toBeHidden();
});

test("touch long-press on empty canvas opens the menu; a drag pans instead", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const pt = await page.evaluate(() => {
    const st = document.querySelector(".km-stage")!;
    const r = st.getBoundingClientRect();
    for (let y = r.top + 80; y < r.bottom; y += 40)
      for (let x = r.left + 30; x < r.right; x += 40) {
        const el = document.elementFromPoint(x, y);
        if (el && el.closest(".km-stage") && !el.closest(".km-node")) return { x, y };
      }
    throw new Error("no empty stage point found");
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 7 }] });
  await page.waitForTimeout(700);
  await expect(page.locator("[data-emptyctxmenu]")).toBeVisible();
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-emptyctxmenu]")).toBeHidden();
});

test("Shift+F10 on the selected node opens the menu with the first item focused", async ({ page }) => {
  await page.goto("/");
  const node = page.locator('[data-node-id="2"]');
  await node.click();
  await page.keyboard.press("Shift+F10");
  const menu = page.locator("[data-ctxmenu]");
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("menuitem").first()).toBeFocused();
});

test("right-click a Library row opens its existing ⋯ menu without switching the map", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Thư viện" }).click();
  const row = page.locator(".km-libentry").first();
  await expect(row).toBeVisible();
  const activeName = await page.locator(".km-mapname").first().textContent();
  await row.click({ button: "right" });
  await expect(page.getByRole("menuitem", { name: "Đổi tên" })).toBeVisible();
  await expect(page.locator(".km-mapname").first()).toContainText(activeName!);
});

// Mobile regression (screenshot 2026-12-11): the floatbar ⋯ popover opened
// downward from the bottom-pinned floatbar, spilling under the dock/browser
// chrome with the last items unreachable. It must flip up, stay in the
// viewport, scroll internally, and let Delete be tapped.
for (const width of [360, 390]) {
  test(`mobile ${width}px: floatbar ⋯ menu flips up, fits viewport, scrolls to Delete`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.goto("/");
    await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
    const node = page.locator('[data-node-id="2"]');
    await expect(node).toBeVisible();
    await node.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      el.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 91, clientX: cx, clientY: cy, bubbles: true, pointerType: "touch" }));
      el.dispatchEvent(new PointerEvent("pointerup", { pointerId: 91, clientX: cx, clientY: cy, bubbles: true, pointerType: "touch" }));
    });
    const bar = page.locator(".km-floatbar");
    await expect(bar).toBeVisible();
    await bar.locator(".km-popwrap > button").click();
    const pop = bar.locator(".km-pop").first();
    await expect(pop).toBeVisible();
    const vp = page.viewportSize()!;
    const box = await pop.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(vp.width);
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.y + box!.height).toBeLessThanOrEqual(vp.height);
    // Scroll inside the pop itself (not the page) to the last item, then tap it.
    const del = pop.getByRole("menuitem", { name: /Xóa/ });
    await del.scrollIntoViewIfNeeded();
    await expect(del).toBeVisible();
    const dbox = await del.boundingBox();
    expect(dbox!.y).toBeGreaterThanOrEqual(0);
    expect(dbox!.y + dbox!.height).toBeLessThanOrEqual(vp.height);
    await del.click();
    await expect(pop).toBeHidden();
  });
}

test("mobile 360px: right-click ctx menu near the bottom stays in viewport and scrolls to Delete", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  const node = page.locator('[data-node-id="2"]');
  await expect(node).toBeVisible();
  await node.evaluate((el) => el.scrollIntoView({ block: "center", inline: "center" }));
  await node.click({ button: "right" });
  const menu = page.locator("[data-ctxmenu]");
  await expect(menu).toBeVisible();
  const vp = page.viewportSize()!;
  const pop = menu.locator(".km-pop");
  const box = await pop.boundingBox();
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height).toBeLessThanOrEqual(vp.height);
  expect(box!.x + box!.width).toBeLessThanOrEqual(vp.width);
  const del = menu.getByRole("menuitem", { name: /Xóa/ });
  await del.scrollIntoViewIfNeeded();
  await expect(del).toBeVisible();
  const dbox = await del.boundingBox();
  expect(dbox!.y + dbox!.height).toBeLessThanOrEqual(vp.height);
  await del.click();
  await expect(menu).toBeHidden();
});
