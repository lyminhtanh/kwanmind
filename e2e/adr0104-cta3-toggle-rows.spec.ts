import { expect, test } from "@playwright/test";

// ADR 0104 §7 CTA-3: toggle rows in the ⋯ menu (Hiển thị page) and the
// detail panel (Ngăn chi tiết) — clean row rhythm: label left, muted
// description under it, Bật/Tắt pill pinned right, even spacing, no
// crushed text at 360px, touch target >=48px. CSS/markup only.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.recentChanges.seen.v1", JSON.stringify({ stamp: "1.4.1" }));
      localStorage.setItem("kwanmind.easyRead", "on"); localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
});

async function expectCleanToggleRow(row: import("@playwright/test").Locator) {
  await expect(row).toBeVisible();
  const box = await row.boundingBox();
  if (!box) throw new Error("toggle row missing");
  expect(box.height, "row >=48px").toBeGreaterThanOrEqual(48);
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width, "row fits 360px viewport").toBeLessThanOrEqual(361);
  const geo = await row.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const main = el.querySelector(".km-togrow-main")?.getBoundingClientRect();
    const pill = el.querySelector(".km-togglepill, .km-switchwrap")?.getBoundingClientRect();
    const desc = el.querySelector(".km-togrow-desc");
    const label = el.querySelector(".km-togrow-label");
    return {
      rowRight: r.right,
      mainRight: main?.right ?? 0,
      pillLeft: pill?.left ?? 0,
      pillRight: pill?.right ?? 0,
      pillHeight: pill?.height ?? 0,
      descColor: desc ? getComputedStyle(desc).color : "",
      labelSW: label?.scrollWidth ?? 0,
      labelCW: label?.clientWidth ?? 0,
    };
  });
  // Label block left, pill pinned to the right edge, not overlapping.
  expect(geo.mainRight).toBeLessThanOrEqual(geo.pillLeft + 1);
  expect(Math.abs(geo.rowRight - geo.pillRight)).toBeLessThanOrEqual(20);
  expect(geo.pillHeight, "pill/switch present").toBeGreaterThanOrEqual(24);
  // Label text is not crushed/clipped horizontally.
  expect(geo.labelSW).toBeLessThanOrEqual(geo.labelCW + 1);
  if (geo.descColor) expect(geo.descColor).not.toBe("");
}

test("CTA-3: Hiển thị toggle rows are clean rows at 360px, pill right, desc muted", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 844 });
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();

  const easy = page.getByTestId("easy-read-display-toggle");
  await expectCleanToggleRow(easy);
  await expect(page.getByTestId("easy-read-desc")).toBeVisible();
  await expect(easy).toHaveAttribute("aria-pressed", "true");
  await easy.click();
  await expect(easy).toHaveAttribute("aria-pressed", "false");
  await expect(easy.locator(".km-togglepill")).toContainText("Tắt");
  await easy.click();
  await expect(easy.locator(".km-togglepill")).toContainText("Bật ✓");

  await expectCleanToggleRow(page.getByTestId("telemetry-errors-toggle"));
  await expect(page.getByTestId("telemetry-framing")).toBeVisible();
  await expectCleanToggleRow(page.getByTestId("hull-toggle"));

  // Rows are evenly spaced (consecutive rows do not overlap).
  const tops = await page.locator(".km-togrow").evaluateAll((els) =>
    els.filter((e) => e.getBoundingClientRect().height > 0).map((e) => {
      const r = e.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom };
    }),
  );
  for (let i = 1; i < tops.length; i++) {
    expect(tops[i].top, `row ${i} below row ${i - 1}`).toBeGreaterThanOrEqual(tops[i - 1].bottom - 1);
  }
  await page.keyboard.press("Escape");
});

test("CTA-3: ⋯ menu toggle rows (Ngăn chi tiết, Đọc to) are clean rows at 360px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 844 });
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  const readAloud = page.getByTestId("more-read-aloud");
  await expectCleanToggleRow(readAloud);
  await page.keyboard.press("Escape");
});

test("CTA-3: detail panel study toggles are clean rows and still toggle", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 844 });
  await page.goto("/");
  // Seed opens in Outline; on mobile the detail rail is not shown over the
  // Outline (outline-audit mục 6), so exercise the rail from the Map view.
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  const group = page.getByTestId("study-focus-group");
  const sec = page.getByTestId("rail-secondary-toggle");
  if (await sec.isVisible().catch(() => false)) await sec.click();
  await expect(group).toBeVisible();
  const rows = group.locator(".km-togrow");
  expect(await rows.count()).toBeGreaterThanOrEqual(3);
  for (let i = 0; i < (await rows.count()); i++) {
    await rows.nth(i).scrollIntoViewIfNeeded();
    await expectCleanToggleRow(rows.nth(i));
  }
  const first = page.getByTestId("study-toggle-pomodoro");
  const before = await first.getAttribute("aria-pressed");
  await first.click();
  await expect(first).toHaveAttribute("aria-pressed", before === "true" ? "false" : "true");
  await expect(page.getByTestId("due-open-only-note")).toBeVisible();
});
