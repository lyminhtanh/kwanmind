import { expect, test, type Page } from "@playwright/test";

test.use({ hasTouch: true, isMobile: true });

async function seedReturning(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.recentChanges.seen.v1", JSON.stringify({ stamp: "1.4.1" }));
    localStorage.setItem("kwanmind.onboarding.v1", JSON.stringify({ v: 1, state: { v: 1, step: "done", completed: ["theme", "stylesheet", "sample", "firstMap"], skipped: [], themeChoice: null, stylesheetChoice: null, sampleViewed: true, sampleDismissed: false, firstMapStarted: true, history: [], error: null, collapsed: false, lang: "vi" } }));
    localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
  });
}

async function openBranchFloatbar(page: Page) {
  const dock = page.locator(".km-dock");
  await expect(dock).toBeVisible();
  await dock.getByRole("button", { name: /Vừa khung/ }).tap();
  const branch = page.locator('.km-node[data-node-role="branch"]').first();
  await branch.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const init = { pointerId: 91, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, bubbles: true, pointerType: "touch" };
    el.dispatchEvent(new PointerEvent("pointerdown", init));
    el.dispatchEvent(new PointerEvent("pointerup", init));
  });
  await expect(page.locator(".km-floatbar")).toBeVisible();
  return branch;
}

for (const width of [360, 390]) {
  test(`mobile audit chrome and floatbar at ${width}x844`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await seedReturning(page);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/");
    await expect(page.locator(".km-dock")).toBeVisible();
    await page.waitForTimeout(500);
    expect(errors.filter((message) => /hydration/i.test(message))).toEqual([]);

    const nameBox = await page.getByTestId("topbar-mapname").boundingBox();
    expect(nameBox!.height).toBeGreaterThanOrEqual(48);
    const dock = await page.locator(".km-dock").evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, right: r.right, scrollWidth: el.scrollWidth, clientWidth: el.clientWidth };
    });
    expect(dock.scrollWidth).toBeLessThanOrEqual(dock.clientWidth + 1);
    for (const button of await page.locator(".km-dock button").all()) {
      const box = await button.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(48);
      expect(box!.height).toBeGreaterThanOrEqual(48);
      expect(box!.x).toBeGreaterThanOrEqual(dock.x - 1);
      expect(box!.x + box!.width).toBeLessThanOrEqual(dock.right + 1);
    }

    await page.locator(".km-morebtn").tap();
    const pop = await page.locator(".km-displaypop").boundingBox();
    expect(pop!.x).toBeGreaterThanOrEqual(8);
    expect(pop!.x + pop!.width).toBeLessThanOrEqual(width - 8);
    for (const button of await page.locator(".km-displaypop button").all()) {
      if (!(await button.isVisible())) continue;
      const box = await button.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(48);
      expect(parseFloat(await button.evaluate((el) => getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(14);
    }
    await page.keyboard.press("Escape");

    await page.locator(".km-libwrap > button").tap();
    for (const button of await page.locator(".km-libdrawer button").all()) {
      if (!(await button.isVisible())) continue;
      const box = await button.boundingBox();
      if (!box || box.y < 0 || box.y > 844) continue;
      expect(box.height).toBeGreaterThanOrEqual(48);
      expect(parseFloat(await button.evaluate((el) => getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(14);
    }
    await page.keyboard.press("Escape");

    await openBranchFloatbar(page);
    const primary = page.locator(".km-float-primary");
    await expect(primary).toHaveClass(/km-float-edit/);
    await expect(primary).toContainText("Sửa");
    const primaryLabel = await primary.locator(".km-docklab").evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
    expect(primaryLabel.scroll).toBeLessThanOrEqual(primaryLabel.client + 1);
    const bar = await page.locator(".km-floatbar").boundingBox();
    const dockBox = await page.locator(".km-dock").boundingBox();
    expect(bar!.height).toBeLessThanOrEqual(64);
    expect(bar!.y + bar!.height).toBeLessThanOrEqual(dockBox!.y);
    expect(bar!.x).toBeGreaterThanOrEqual(0);
    expect(bar!.x + bar!.width).toBeLessThanOrEqual(width);
    const tops = await page.locator(".km-floatbar button:visible").evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().y)));
    expect(new Set(tops).size).toBe(1);
    for (const button of await page.locator(".km-floatbar button:visible").all()) {
      const box = await button.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(48);
      expect(box!.height).toBeGreaterThanOrEqual(48);
      expect(box!.x).toBeGreaterThanOrEqual(bar!.x - 1);
      expect(box!.x + box!.width).toBeLessThanOrEqual(bar!.x + bar!.width + 1);
    }
  });

  test(`mobile audit context menu and centred editor at ${width}x844`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await seedReturning(page);
    await page.goto("/");
    const branch = await openBranchFloatbar(page);
    await page.waitForTimeout(850);
    const box = await branch.boundingBox();
    const cdp = await page.context().newCDPSession(page);
    const x = box!.x + box!.width * 0.25;
    const y = box!.y + box!.height / 2;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    await page.waitForTimeout(1200);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    const menu = page.locator("[data-ctxmenu] .km-ctxpop");
    await expect(menu).toBeVisible();
    await page.waitForTimeout(500);
    await expect(menu).toBeVisible();
    const menuBox = await menu.boundingBox();
    const dockBox = await page.locator(".km-dock").boundingBox();
    expect(menuBox!.y + menuBox!.height).toBeLessThanOrEqual(dockBox!.y);
    const deleteItem = menu.locator(".km-danger");
    await deleteItem.scrollIntoViewIfNeeded();
    const deleteBox = await deleteItem.boundingBox();
    expect(deleteBox!.height).toBeGreaterThanOrEqual(48);
    expect(deleteBox!.y).toBeGreaterThanOrEqual(menuBox!.y);
    expect(deleteBox!.y + deleteBox!.height).toBeLessThanOrEqual(menuBox!.y + menuBox!.height + 1);
    await page.keyboard.press("Escape");

    await openBranchFloatbar(page);
    await page.locator(".km-float-edit").tap();
    const modal = await page.locator(".km-editmodal").boundingBox();
    expect(Math.abs(modal!.y + modal!.height / 2 - 844 / 2)).toBeLessThanOrEqual(1);
  });
}

test("mobile audit first load is readable and onboarding actions stay visible", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 844 });
  await page.addInitScript(() => {
    localStorage.removeItem("kwanmind.onboarding.v1");
    localStorage.removeItem("kwanmind.welcome.v1");
    localStorage.removeItem("kwanmind.recentChanges.seen.v1");
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByTestId("onboarding-card")).toBeVisible();
  expect(errors.filter((message) => /hydration/i.test(message))).toEqual([]);
  const zoom = await page.locator(".km-canvas > div").first().evaluate((el) => Number(/scale\(([\d.]+)\)/.exec((el as HTMLElement).style.transform)?.[1]));
  expect(zoom).toBeGreaterThanOrEqual(0.9);
  const nodeBox = await page.locator(".km-node").first().boundingBox();
  expect(nodeBox!.height).toBeGreaterThanOrEqual(48);

  for (const step of ["theme", "stylesheet", "sample", "firstMap"]) {
    const card = page.getByTestId("onboarding-card");
    await expect(card).toHaveAttribute("data-step", step);
    const cardBox = await card.boundingBox();
    for (const button of await card.locator(".km-ob-foot button, .km-ob-actions button").all()) {
      if (!(await button.isVisible())) continue;
      const box = await button.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(48);
      expect(box!.height).toBeGreaterThanOrEqual(48);
      expect(box!.y).toBeGreaterThanOrEqual(cardBox!.y - 1);
      expect(box!.y + box!.height).toBeLessThanOrEqual(cardBox!.y + cardBox!.height + 1);
    }
    if (step === "theme" || step === "stylesheet") await page.getByTestId("onboarding-next").tap();
    else if (step === "sample") await page.getByTestId("onboarding-dismiss-sample").tap();
  }
  await page.getByTestId("onboarding-skip-all").tap();
  const welcome = page.locator(".km-welcome");
  await expect(welcome).toBeVisible();
  const welcomeBox = await welcome.boundingBox();
  for (const button of await welcome.locator(".km-welcome-actions button").all()) {
    const box = await button.boundingBox();
    expect(box!.y).toBeGreaterThanOrEqual(welcomeBox!.y - 1);
    expect(box!.y + box!.height).toBeLessThanOrEqual(welcomeBox!.y + welcomeBox!.height + 1);
  }
  await page.locator(".km-node").first().tap();
  await expect(page.locator(".km-floatbar")).not.toBeVisible();
});
