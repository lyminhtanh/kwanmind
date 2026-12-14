import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.addInitScript(() => localStorage.setItem("kwanmind.easyRead", "on")); }); // ADR 0131: this spec asserts the ON layout

// Mobile detail-panel clarity (screenshot 2026-12-11): definition in the other
// language gets a one-tap switch hint; Language and Shown depth are separate
// rows at <=640px; secondary options (Explain, Due date …) collapse behind
// "More options" on mobile only.

test("mobile 360px: VI-only definition hints EN->VI switch, secondary folded, lang/depth rows separate", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  await page.locator(".km-node").first().waitFor();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  const rail = page.locator(".km-rail");
  await expect(rail).toBeVisible();

  // Select Huế (definition only in VI in the sample map) via the outline.
  await page.getByTestId("rail-outline-toggle").click();
  await rail.locator(".km-outline-item", { hasText: "Huế" }).first().click();
  await expect(rail.locator('[aria-current="true"]')).toContainText("Huế");

  // Panel language EN while the definition exists only in VI.
  await rail.getByRole("group", { name: "Ngôn ngữ" }).getByRole("button", { name: "EN" }).click();
  await expect(rail.locator("textarea")).toHaveValue("");
  const hint = page.getByTestId("def-other-lang-hint");
  await expect(hint).toContainText("Định nghĩa đang có ở tiếng Việt -- bấm VI để sửa");
  await page.getByTestId("def-other-lang-switch").click();
  await expect(rail.locator("textarea")).toHaveValue(/sông Hương/);
  await expect(hint).toBeHidden();

  // Secondary options folded on mobile until the toggle opens them.
  const toggle = page.getByTestId("rail-secondary-toggle");
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(rail.locator("#km-rail-secondary")).toBeHidden();
  await expect(rail.getByText("Hạn", { exact: true })).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(rail.getByText("Hạn", { exact: true })).toBeVisible();

  // Language row and Shown-depth row do not overlap / interleave.
  const segBox = await rail.locator(".km-rail-seg").boundingBox();
  const levelBox = await rail.locator(".km-rail-level").boundingBox();
  expect(segBox && levelBox).toBeTruthy();
  expect(levelBox!.y).toBeGreaterThanOrEqual(segBox!.y + segBox!.height - 1);
});

test("breadcrumb hidden on mobile 360px, visible on desktop 1440px (detail panel)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  await page.locator(".km-node").first().waitFor();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  const rail = page.locator(".km-rail");
  await expect(rail).toBeVisible();
  await expect(rail.locator(".km-railcrumbs")).toBeHidden();
  // Other railhead controls move up into the vacated row space / stay usable.
  await expect(rail.locator(".km-railclose")).toBeVisible();

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(300);
  await expect(rail.locator(".km-railcrumbs")).toBeVisible();
});

test("mobile outline: explicit Ngăn chi tiết open lands inside viewport after transition", async ({ page }) => {
  for (const vp of [{ width: 360, height: 740 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(vp);
    await page.goto("/");
    await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
    await page.waitForTimeout(300);
    await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
    // ADR 0138 §4: open state now restores reliably after goto (deferred hydration),
    // so the second viewport iteration may already be open — the menu item toggles.
    const alreadyOpen = (await page.locator(".km-rail").evaluate((el) => (el.closest(".km-wrap") as HTMLElement)?.className ?? "")).includes("rail-open");
    if (alreadyOpen) { await page.keyboard.press("Escape"); } else { await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click(); }
    await page.waitForTimeout(600);
    // ADR 0138 §4: hydration is deferred one tick; poll for the open state instead of sampling once.
    await expect.poll(() => page.locator(".km-rail").evaluate((el) => (el.closest(".km-wrap") as HTMLElement)?.className ?? "")).toContain("rail-open");
    const m = await page.locator(".km-rail").evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, transform: getComputedStyle(el).transform, wrap: (el.closest(".km-wrap") as HTMLElement)?.className, vh: innerHeight };
    });
    expect(m.wrap).toContain("rail-open");
    expect(m.transform).toBe("matrix(1, 0, 0, 1, 0, 0)");
    expect(m.top).toBeGreaterThanOrEqual(0);
    expect(m.bottom).toBeLessThanOrEqual(m.vh + 1);
  }
});
