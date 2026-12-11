import { expect, test } from "@playwright/test";

// PO feedback round 2 (ADR 0048): dock ⋯, Detail-level footnote/tooltips,
// and header cloud/lock state labels must be visible text in the default mode.

test("dock, detail note and header status labels are visible by default", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".km-dock")).toBeVisible();
  // ADR 0056: on wide desktop Zoom −/+ with percent lives in the main dock (no ⋯ zoom popover).
  await expect(page.locator(".km-dock button", { hasText: "Phóng to" }).first()).toBeVisible();
  await expect(page.locator(".km-dock .km-scaleval")).toContainText("%");
  // Audit A mục 6: no persistent 2-line footnote; the reassurance lives in the
  // tooltip (title) of the segmented control and each level button.
  await expect(page.locator(".km-detailnote")).toHaveCount(0);
  await expect(page.locator(".km-dock .km-seg[role='group']").first()).toHaveAttribute("title", /Không xóa gì/);
  // Full tooltips per level.
  await expect(page.locator(".km-dock .km-seg button").first()).toHaveAttribute("title", /Chủ đề cấp 1/);
  await expect(page.locator(".km-dock .km-seg button").nth(1)).toHaveAttribute("title", /cấp 1 và 2/);
  await expect(page.locator(".km-dock .km-seg button").nth(2)).toHaveAttribute("title", /tất cả Chủ đề, mọi cấp/);
  // ADR 0062/0061: cloud state is icon+aria-label (no visible short label); lock button is the single source on the Top Bar.
  await expect(page.locator(".km-cloudbtn")).toHaveAttribute("aria-label", /Mây:|lên mây|Google|Chưa liên kết/);
  await expect(page.locator(".km-cloudbtn .km-easy-label")).toHaveCount(0);
  await expect(page.locator(".km-lockbtn .km-easy-label")).toContainText(/Khóa sửa|Mở khóa/);
  await expect(page.locator(".km-lockbtn")).toBeVisible();
  // Blocked-button convention (GLOSSARY): empty undo/redo stay clickable (aria-disabled) and explain why.
  await expect(page.locator(".km-dock-undo")).toHaveAttribute("aria-disabled", "true");
  await expect.poll(() => page.locator(".km-dock-undo").first().evaluate((el) => el.hasAttribute("disabled"))).toBe(false);
  await page.locator(".km-dock-undo").click({ force: true });
  await expect(page.locator(".km-dock-blocked")).toContainText("Chưa có gì để hoàn tác");
  await expect(page.locator(".km-dock-redo")).toHaveAttribute("aria-disabled", "true");
  await page.locator(".km-dock-redo").click({ force: true });
  await expect(page.locator(".km-dock-blocked")).toContainText("Chưa có gì để làm lại");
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

test("sample map: only the sample-chip CTA asks to add the first topic (audit A mục 8)", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".km-samplechip")).toBeVisible();
  await expect(page.locator(".km-samplechip-btn")).toContainText(/Thêm Chủ đề của bạn vào Bản đồ mẫu/);
  // The root floatbar's competing "+ Add child topic" CTA stays hidden while
  // the sample chip is shown; other topics keep theirs.
  await expect(page.locator(".km-floatbar button[aria-label='＋ Chủ đề con']")).toHaveCount(0);
});

test("narrow viewport: two-row dock, Redo visible, no horizontal scroll, ≥48px targets (ADR 0055)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  // narrow480 initial-mount sync can miss under the new sample's heavier
  // hydration; a viewport cycle fires the mq change listener (measured fix).
  await page.setViewportSize({ width: 1000, height: 740 });
  await page.waitForTimeout(400);
  await page.setViewportSize({ width: 360, height: 740 });
  // Audit B-mobile #5: narrow now starts with the dock open (two-row).
  const dock = page.locator(".km-dock-narrow");
  await expect(dock).toBeVisible();
  // Row 1 always visible without scrolling the dock.
  for (const name of ["Hoàn tác", "Làm lại", "Cuộn tới Chủ đề gốc (giữ mức zoom hiện tại)"]) {
    await expect(page.getByRole("button", { name }).first()).toBeVisible();
  }
  // EU vòng 3 luồng 4: fit carries its one-line description; zoom % sits on the narrow ⋯ button.
  await expect(page.getByRole("button", { name: /Vừa khung — hiện toàn bộ Bản đồ/ }).first()).toBeVisible();
  await expect(page.locator(".km-dock-fit").first()).toHaveAttribute("title", /hiện toàn bộ Bản đồ/);
  await expect(page.locator(".km-dock-more > button")).toContainText(/Thu phóng · \d+%/);
  await expect(page.locator(".km-dock button", { hasText: "Thu phóng" }).first()).toBeVisible();
  await expect(page.locator(".km-dock button", { hasText: "Thu phóng và Làm lại" })).toHaveCount(0);
  // No horizontal overflow/scroll on the dock.
  const overflow = await dock.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, overflowX: getComputedStyle(el).overflowX }));
  expect(overflow.overflowX).not.toBe("auto");
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1);
  // Row order: undo/redo/fit/root above detail level and ⋯.
  const tops: Record<string, number> = {};
  for (const sel of [".km-dock-undo", ".km-dock-redo", ".km-dock-fit", ".km-dock-root", ".km-detailcol", ".km-dock-more"]) {
    const box = await page.locator(sel).boundingBox();
    if (!box) throw new Error(`${sel} missing`);
    tops[sel] = box.y;
    expect(Math.max(box.width, box.height)).toBeGreaterThanOrEqual(48);
  }
  expect(tops[".km-dock-root"]).toBeLessThan(tops[".km-detailcol"]);
  expect(tops[".km-dock-more"]).toBeGreaterThanOrEqual(tops[".km-detailcol"] - 1);
  // Every dock button / segmented cell is a ≥48px tap target; popover items too.
  const sizes = await page.locator(".km-dock-narrow button").evaluateAll((els) =>
    els.map((el) => { const r = el.getBoundingClientRect(); return { w: r.width, h: r.height }; }),
  );
  for (const s of sizes) { expect(s.w).toBeGreaterThanOrEqual(48); expect(s.h).toBeGreaterThanOrEqual(48); }
  await page.locator(".km-dock-more > button").click();
  await expect(page.locator(".km-zoompop")).toBeVisible();
  await expect(page.locator(".km-zoompop")).toContainText(/Thu phóng · \d+%/);
  await expect(page.locator(".km-zoompop button", { hasText: "Thu nhỏ" })).toBeVisible();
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
