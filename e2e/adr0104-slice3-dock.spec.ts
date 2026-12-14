import { expect, test } from "@playwright/test";

// ADR 0104 lát 3: at 360px the mobile dock is ONE row (never two rows
// covering the canvas), labels never break mid-word, and the detail
// level + zoom live in the "…" popover with Undo/Redo/Fit/Root/Hide visible.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.recentChanges.seen.v1", JSON.stringify({ stamp: "1.4.1" }));
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      localStorage.setItem("kwanmind.easyRead", "on"); // ADR 0131: this spec asserts the ON layout
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
});

test("ADR 0104 slice 3: 360px dock is one row, labels intact, detail+zoom in popover", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  await page.setViewportSize({ width: 1000, height: 844 });
  await page.waitForTimeout(300);
  await page.setViewportSize({ width: 360, height: 844 });
  const dock = page.locator(".km-dock-narrow");
  await expect(dock).toBeVisible();
  // All direct dock buttons share one vertical centre (single row).
  const centers = await dock.locator("> button, .km-popwrap > button").evaluateAll((els) =>
    els.map((el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; }),
  );
  // PO-M2: priority row is exactly Hoàn tác/Vừa khung/Thu phóng/Ẩn thanh công cụ.
  expect(centers.length).toBe(4);
  for (const c of centers) expect(Math.abs(c - centers[0])).toBeLessThanOrEqual(2);
  // One row tall: no second row of controls below the first.
  const box = await dock.boundingBox();
  if (!box) throw new Error("dock missing");
  expect(box.height).toBeLessThanOrEqual(120);
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(360);
  // Functions of the current dock stay present.
  for (const sel of [".km-dock-undo", ".km-dock-fit", ".km-dock-collapse", ".km-dock-more"]) {
    await expect(dock.locator(sel)).toBeVisible();
  }
  // PO-M2: Làm lại + Về gốc are not on the priority row; they live in Thu phóng.
  await expect(dock.locator(".km-dock-redo")).toHaveCount(0);
  await expect(dock.locator(".km-dock-root")).toHaveCount(0);
  await expect(dock.locator(".km-detailcol")).toHaveCount(0);
  // Labels: no mid-word break, full text within 2 lines, no clipping.
  const labels = await dock.locator(".km-docklab").evaluateAll((els) =>
    els.map((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return { text: el.textContent?.trim() ?? "", h: r.height, lh: parseFloat(cs.lineHeight) || r.height, ow: cs.overflowWrap, sw: el.scrollWidth, cw: el.clientWidth };
    }),
  );
  for (const l of labels) {
    expect(l.ow, l.text).not.toBe("anywhere");
    expect(l.sw, l.text).toBeLessThanOrEqual(l.cw + 1);
    expect(l.h, l.text).toBeLessThanOrEqual(l.lh * 2 + 2);
  }
  // Detail level + zoom reachable in the "…" popover; picking a level closes nothing breaks.
  await dock.locator(".km-dock-more > button").click();
  const pop = page.locator(".km-zoompop");
  await expect(pop).toBeVisible();
  await expect(pop.locator(".km-seg[role='group'][aria-label='Chi tiết tối đa'] button", { hasText: "Đầy đủ" })).toBeVisible();
  await expect(pop.locator(".km-dock-redo-pop")).toBeVisible();
  await expect(pop.locator(".km-dock-root-pop")).toBeVisible();
  await pop.locator(".km-seg button", { hasText: "Gọn" }).click();
  await expect(pop.locator(".km-seg button", { hasText: "Gọn" })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(pop).toHaveCount(0);
});
