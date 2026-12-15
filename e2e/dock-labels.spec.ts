import { expect, test } from "@playwright/test";

// PO feedback round 2 (ADR 0048): dock ⋯, Detail-level footnote/tooltips,
// and header cloud/lock state labels must be visible text in the default mode.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
});

test("dock, detail note and header status labels are visible by default", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("kwanmind.easyRead", "on"));
  await page.reload();
  // ADR 0131: default OFF carries cloud/lock in ⋯ (asserted below).
  await expect(page.locator(".km-dock")).toBeVisible();
  // ADR 0056: on wide desktop Zoom −/+ with percent lives in the main dock (no ⋯ zoom popover).
  await expect(page.locator(".km-dock button", { hasText: "Phóng to" }).first()).toBeVisible();
  await expect(page.locator(".km-dock .km-scaleval")).toContainText("%");
  // Audit A mục 6: no persistent 2-line footnote; the reassurance lives in the
  // tooltip (title) of the segmented control and each level button.
  await expect(page.locator(".km-detailnote")).toHaveCount(0);
  // ADR 0145: the detail seg exists only in Easy Read mode (this test runs ON
  // for the full More menu); Clean mode hides it entirely (pinned Đầy đủ).
  await expect(page.locator(".km-dock .km-seg[aria-label='Chi tiết tối đa']")).toHaveAttribute("title", /Không xóa gì/);
  await expect(page.locator(".km-dock .km-seg[aria-label='Chi tiết tối đa'] button").first()).toHaveAttribute("title", /Chủ đề cấp 1/);
  await expect(page.locator(".km-dock .km-seg[aria-label='Chi tiết tối đa'] button").nth(1)).toHaveAttribute("title", /cấp 1 và 2/);
  await expect(page.locator(".km-dock .km-seg[aria-label='Chi tiết tối đa'] button").nth(2)).toHaveAttribute("title", /tất cả Chủ đề, mọi cấp/);
  // ADR 0062/0061: cloud state is icon+aria-label (no visible short label); lock button is the single source on the Top Bar.
  await expect(page.locator(".km-cloudbtn")).toBeHidden();
  await expect(page.locator(".km-lockbtn")).toBeHidden();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await expect(page.getByRole("menuitem", { name: /Khóa sửa|Mở khóa/ })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: /Mây|Cloud/ }).first()).toBeVisible();
  await page.keyboard.press("Escape");
  // ADR 0117 (audit B-bottombar #1): empty undo/redo are NATIVELY disabled in
  // the dock — not clickable, out of tab order; the reason rides aria-label.
  await expect(page.locator(".km-dock-undo")).toBeDisabled();
  await expect(page.locator(".km-dock-undo")).toHaveAttribute("aria-label", /Chưa có gì để hoàn tác/);
  await expect(page.locator(".km-dock-redo")).toBeDisabled();
  await expect(page.locator(".km-dock-redo")).toHaveAttribute("aria-label", /Chưa có gì để làm lại/);
});

test("overflow (⋯) menu stays inside a short viewport and scrolls internally (audit A mục 7)", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 480 });
  await page.goto("/");
  await page.locator(".km-morebtn").click();
  const pop = page.locator(".km-displaypop");
  await expect(pop).toBeVisible();
  const box = await pop.boundingBox();
  if (!box) throw new Error("overflow popover has no box");
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(480);
  const overflowY = await pop.evaluate((el) => getComputedStyle(el).overflowY);
  expect(overflowY).toBe("auto");
});

test("sample map: no sample-chip guide; root floatbar offers adding a child topic", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".km-samplechip")).toHaveCount(0);
  await page.locator('[data-node-id="1"]').click();
  await expect(page.locator(".km-floatbar").getByRole("button", { name: /Chủ đề con/ })).toBeVisible();
});

test("narrow viewport: one-row PO-M2 dock, Redo in Thu phóng popover, no horizontal scroll, ≥48px targets", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("kwanmind.easyRead", "on"));
  await page.reload();
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  // narrow480 initial-mount sync can miss under the new sample's heavier
  // hydration; a viewport cycle fires the mq change listener (measured fix).
  await page.setViewportSize({ width: 1000, height: 740 });
  await page.waitForTimeout(400);
  await page.setViewportSize({ width: 360, height: 740 });
  // Audit B-mobile #5 / ADR 0104 lát 3: narrow starts open, one row.
  const dock = page.locator(".km-dock-narrow");
  await expect(dock).toBeVisible();
  // Row 1 always visible without scrolling the dock.
  for (const name of ["Hoàn tác"]) {
    await expect(page.getByRole("button", { name }).first()).toBeVisible();
  }
  await expect(page.locator(".km-dock-narrow .km-dock-redo")).toHaveCount(0);
  await expect(page.locator(".km-dock-narrow .km-dock-root")).toHaveCount(0);
  // EU vòng 3 luồng 4: fit carries its one-line description; zoom % sits on the narrow ⋯ button.
  await expect(page.getByRole("button", { name: /Vừa khung — hiện toàn bộ Bản đồ/ }).first()).toBeVisible();
  await expect(page.locator(".km-dock-fit").first()).toHaveAttribute("title", /hiện toàn bộ Bản đồ/);
  await expect(page.locator(".km-dock-more > button")).toContainText("Thu phóng");
  await expect(page.locator(".km-dock button", { hasText: "Thu phóng" }).first()).toBeVisible();
  await expect(page.locator(".km-dock button", { hasText: "Thu phóng và Làm lại" })).toHaveCount(0);
  // No horizontal overflow/scroll on the dock.
  const overflow = await dock.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, overflowX: getComputedStyle(el).overflowX }));
  expect(overflow.overflowX).not.toBe("auto");
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1);
  // ADR 0104 lát 3: one row — detail level folds into the "…" popover.
  const centers = await dock.locator("> button, .km-popwrap > button").evaluateAll((els) =>
    els.map((el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; }),
  );
  expect(centers.length).toBe(4); // PO-M2 priority row only
  const mid = centers[0];
  for (const c of centers) expect(Math.abs(c - mid)).toBeLessThanOrEqual(2);
  await expect(page.locator(".km-dock .km-detailcol")).toHaveCount(0);
// Every dock button / segmented cell is a ≥48px tap target; popover items too.
  const sizes = await page.locator(".km-dock-narrow button").evaluateAll((els) =>
    els.map((el) => { const r = el.getBoundingClientRect(); return { w: r.width, h: r.height }; }),
  );
  for (const s of sizes) { expect(s.w).toBeGreaterThanOrEqual(48); expect(s.h).toBeGreaterThanOrEqual(48); }
  await page.locator(".km-dock-more > button").click();
  await expect(page.locator(".km-zoompop")).toBeVisible();
  await expect(page.locator(".km-zoompop")).toContainText(/Thu phóng · \d+%/);
  await expect(page.locator(".km-zoompop button", { hasText: "Thu nhỏ" })).toBeVisible();
  await expect(page.locator(".km-zoompop .km-seg[role='group']")).toBeVisible();
  await expect(page.locator(".km-zoompop .km-dock-redo-pop")).toBeVisible();
  await expect(page.locator(".km-zoompop .km-dock-root-pop")).toBeVisible();
  const popSizes = await page.locator(".km-zoompop button").evaluateAll((els) =>
    els.map((el) => { const r = el.getBoundingClientRect(); return { w: r.width, h: r.height }; }),
  );
  expect(popSizes.length).toBeGreaterThan(0);
  for (const s of popSizes) { expect(s.h).toBeGreaterThanOrEqual(48); }
  // EU vòng4 luồng5 điểm2: zoom clicks keep the popover open for repeats;
  // only Esc / scrim (outside) closes it.
  await page.locator(".km-zoompop button", { hasText: "Phóng to" }).click();
  await expect(page.locator(".km-zoompop")).toBeVisible();
  await page.locator(".km-zoompop button", { hasText: "Phóng to" }).click();
  await expect(page.locator(".km-zoompop")).toBeVisible();
  await page.locator(".km-zoompop button", { hasText: "Thu nhỏ" }).click();
  await expect(page.locator(".km-zoompop")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".km-zoompop")).toHaveCount(0);
});
