import { expect, test, type Page } from "@playwright/test";

// At 360px the first-load Fit can land the target node under the onboarding
// card / sample chip (both intercept clicks). Dismiss those overlays the way
// a user would, and wait for the stage to settle, before aiming at the node.
async function dismissOverlays(page: Page) {
  await expect(page.locator(".km-stage")).toBeVisible();
  // The onboarding card mounts a beat after the stage; wait for it, then
  // close through its steps until it is gone.
  const card = page.getByTestId("onboarding-card");
  await card.waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
  for (let i = 0; i < 6 && (await card.isVisible().catch(() => false)); i++) {
    await page.getByTestId("onboarding-close").click();
    await card.waitFor({ state: "hidden", timeout: 2000 }).catch(() => {});
  }
  const chipClose = page.locator(".km-samplechip-close");
  if (await chipClose.isVisible().catch(() => false)) await chipClose.click();
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("kwanmind.easyRead", "on")); // ADR 0131: ON layout
});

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
  await dismissOverlays(page);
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

// Outside-click close (screenshot 2026-12-11): tapping/clicking anywhere
// outside the menu frame (empty canvas or another node) closes it at once;
// the first tap only closes — it must not also select the tapped node. A
// click inside the menu frame (padding) or scrolling inside it must not
// close it before an item is chosen. Esc behaviour is covered above.
async function outsidePoint(page: import("@playwright/test").Page, sel: string) {
  return page.evaluate((s) => {
    const menu = document.querySelector(s)!;
    const mr = (menu.classList.contains("km-pop") ? menu : menu.querySelector(".km-pop"))!.getBoundingClientRect();
    const st = document.querySelector(".km-stage")!.getBoundingClientRect();
    for (let y = mr.bottom + 30; y < st.bottom - 10; y += 20)
      for (let x = st.left + 10; x < st.right - 10; x += 20) {
        if (x >= mr.left - 5 && x <= mr.right + 5 && y >= mr.top - 5 && y <= mr.bottom + 5) continue;
        const el = document.elementFromPoint(x, y);
        if (el && el.closest(".km-stage") && !el.closest(".km-node")) return { x, y };
      }
    // fallback: above the menu
    for (let y = st.top + 10; y < mr.top - 10; y += 20)
      for (let x = st.left + 10; x < st.right - 10; x += 20) {
        const el = document.elementFromPoint(x, y);
        if (el && el.closest(".km-stage") && !el.closest(".km-node")) return { x, y };
      }
    // fallback: beside the menu (a tall menu flipped to the viewport top
    // leaves no above/below point, but the strip beside it is still outside)
    for (let y = st.top + 10; y < st.bottom - 10; y += 20)
      for (let x = st.left + 10; x < st.right - 10; x += 20) {
        if (x >= mr.left - 5 && x <= mr.right + 5) continue;
        const el = document.elementFromPoint(x, y);
        if (el && el.closest(".km-stage") && !el.closest(".km-node")) return { x, y };
      }
    throw new Error("no outside point");
  }, sel);
}

test("desktop: click outside the node context menu closes it; click inside its frame does not", async ({ page }) => {
  await page.goto("/");
  const node = page.locator('[data-node-id="2"]');
  await expect(node).toBeVisible();
  await node.evaluate((el) => el.scrollIntoView({ block: "center", inline: "center" }));
  await node.click({ button: "right" });
  const menu = page.locator("[data-ctxmenu]");
  await expect(menu).toBeVisible();
  // Inside the frame (pop padding, not an item): must stay open.
  const pop = menu.locator(".km-pop");
  const box = (await pop.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + 4);
  await expect(menu).toBeVisible();
  // Scrolling inside the menu must not close it either.
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, 300);
  await expect(menu).toBeVisible();
  // Outside on empty canvas: closes.
  const pt = await outsidePoint(page, "[data-ctxmenu]");
  await page.mouse.click(pt.x, pt.y);
  await expect(menu).toBeHidden();
});

test("desktop: click on another node while the menu is open only closes it, without selecting that node", async ({ page }) => {
  await page.goto("/");
  const node2 = page.locator('[data-node-id="2"]');
  await expect(node2).toBeVisible();
  await node2.evaluate((el) => el.scrollIntoView({ block: "center", inline: "center" }));
  await node2.click({ button: "right" });
  const menu = page.locator("[data-ctxmenu]");
  await expect(menu).toBeVisible();
  const otherId = await page.evaluate(() => {
    const mr = document.querySelector("[data-ctxmenu] .km-pop")!.getBoundingClientRect();
    for (const el of document.querySelectorAll("[data-node-id]")) {
      const id = el.getAttribute("data-node-id");
      if (id === "2") continue;
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      if (cx < mr.left || cx > mr.right || cy < mr.top || cy > mr.bottom) return id;
    }
    return null;
  });
  test.skip(otherId === null, "no node outside the menu");
  const other = page.locator(`[data-node-id="${otherId}"]`);
  await other.click({ force: true }); // lands on the scrim: first tap only closes
  await expect(menu).toBeHidden();
  await expect(other).not.toBeFocused();
});

test("desktop: click outside the empty-canvas menu closes it", async ({ page }) => {
  await page.goto("/");
  await page.locator(".km-canvas").click({ button: "right", position: { x: 5, y: 5 } });
  const menu = page.locator("[data-emptyctxmenu]");
  await expect(menu).toBeVisible();
  const pt = await outsidePoint(page, "[data-emptyctxmenu]");
  await page.mouse.click(pt.x, pt.y);
  await expect(menu).toBeHidden();
});

test("mobile 360px: tap outside the node context menu closes it; tap inside its frame does not", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  await dismissOverlays(page);
  const node = page.locator('[data-node-id="2"]');
  await expect(node).toBeVisible();
  await node.evaluate((el) => el.scrollIntoView({ block: "center", inline: "center" }));
  await node.click({ button: "right" });
  const menu = page.locator("[data-ctxmenu]");
  await expect(menu).toBeVisible();
  const pop = menu.locator(".km-pop");
  const box = (await pop.boundingBox())!;
  const cdp = await page.context().newCDPSession(page);
  const tap = async (x: number, y: number) => {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 31 }] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  // CI flake (PR #569, twice): the menu can still be settling/flipping when
  // boundingBox() is read, so a tap at box.y+4 lands on the scrim and closes
  // it. Wait for the box to stop changing, then pick a point verified (via
  // elementFromPoint) to be inside the pop frame but not on an item.
  // The menu can flip (e.g. y 313→108) a beat after first paint, so wait
  // in-page until the pop rect is unchanged across 3 consecutive frames.
  await page.evaluate(async () => {
    const popEl = document.querySelector("[data-ctxmenu] .km-pop")!;
    let prev = "", stable = 0;
    for (let i = 0; i < 180 && stable < 3; i++) {
      await new Promise((r) => requestAnimationFrame(r));
      const cur = JSON.stringify(popEl.getBoundingClientRect().toJSON());
      stable = cur === prev ? stable + 1 : 0;
      prev = cur;
    }
    if (stable < 3) throw new Error("menu pop never settled");
  });
  const inside = await page.evaluate(() => {
    const popEl = document.querySelector("[data-ctxmenu] .km-pop")!;
    const r = popEl.getBoundingClientRect();
    for (let y = r.top + 2; y < r.bottom - 2; y += 2)
      for (let x = r.left + r.width / 2 - 2; x <= r.left + r.width / 2 + 2; x += 2) {
        const el = document.elementFromPoint(x, y);
        if (el && el.closest(".km-pop") && !el.closest('[role="menuitem"]')) return { x, y };
      }
    throw new Error("no inside-frame point");
  });
  await tap(inside.x, inside.y);
  await expect(menu).toBeVisible();
  const pt = await outsidePoint(page, "[data-ctxmenu]");
  await tap(pt.x, pt.y);
  await expect(menu).toBeHidden();
});

test("desktop: floatbar ⋯ popover (same scrim mechanism) closes on outside click, stays on inside click", async ({ page }) => {
  await page.goto("/");
  const node = page.locator('[data-node-id="2"]');
  await expect(node).toBeVisible();
  await node.evaluate((el) => el.scrollIntoView({ block: "center", inline: "center" }));
  await node.click();
  const bar = page.locator(".km-floatbar");
  await expect(bar).toBeVisible();
  await bar.locator(".km-popwrap > button").first().click();
  const pop = bar.locator(".km-pop").first();
  await expect(pop).toBeVisible();
  const box = (await pop.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + 4);
  await expect(pop).toBeVisible();
  const pt = await outsidePoint(page, ".km-floatbar .km-pop");
  await page.mouse.click(pt.x, pt.y);
  await expect(pop).toBeHidden();
});
