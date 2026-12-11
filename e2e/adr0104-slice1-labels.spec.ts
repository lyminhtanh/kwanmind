import { expect, test } from "@playwright/test";

// ADR 0104 lát 1: at 360px no floatbar/dock label breaks mid-word or
// vertically per syllable. Labels size their buttons (width:auto over the
// --control-min floor) and wrap only at word boundaries (overflow-wrap:normal,
// never anywhere), reading in full within one row for the floatbar.

test.beforeEach(async ({ page }) => {
  // Returning user: dismiss the first-open welcome card so it cannot cover or
  // intercept the node click at 360px (same seed as desktop-labels.spec.ts).
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
});

test("ADR 0104 slice 1: 360px floatbar labels intact, one row, inside viewport", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 844 });
  await page.goto("/");
  // Real click on a node near the root (same selection path as floatbar-zoom.spec.ts);
  // synthetic pointer events on node 2 were flaky off-viewport at 360px in CI.
    // Synthetic pointer selection on node 11 (in-view after first-open Fit at
  // 360px), waiting for layout to settle first: Playwright's click action
  // kept losing the element to re-render while scrolling it into view in CI.
  const node = page.locator('[data-node-id="11"]');
  await expect(node).toBeVisible();
  await page.waitForTimeout(1000);
  const box = await node.boundingBox();
  if (!box) throw new Error("node missing");
  await page.evaluate(
    (a) => {
      document.querySelector(a.sel)?.dispatchEvent(
        new PointerEvent("pointerdown", { pointerId: 91, clientX: a.cx, clientY: a.cy, bubbles: true, pointerType: "touch" }),
      );
      document.querySelector(a.sel)?.dispatchEvent(
        new PointerEvent("pointerup", { pointerId: 91, clientX: a.cx, clientY: a.cy, bubbles: true, pointerType: "touch" }),
      );
    },
    { cx: box.x + box.width / 2, cy: box.y + box.height / 2, sel: '[data-node-id="11"]' },
  );
  const bar = page.locator(".km-floatbar");
  await expect(bar).toBeVisible();
  const labels = await bar.locator(".km-docklab").evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return {
        text: el.textContent?.trim() ?? "",
        height: r.height,
        lineHeight: parseFloat(cs.lineHeight) || r.height,
        overflowWrap: cs.overflowWrap,
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
      };
    }),
  );
  expect(labels.length).toBeGreaterThanOrEqual(3);
  for (const label of labels) {
    expect(label.overflowWrap, label.text).not.toBe("anywhere");
    // Full label fits its button: no clipped/vertical per-syllable break.
    expect(label.scrollWidth, label.text).toBeLessThanOrEqual(label.clientWidth + 1);
    expect(label.height, label.text).toBeLessThanOrEqual(label.lineHeight * 2 + 2);
  }
  const texts = labels.map((l) => l.text);
  expect(texts).toContain("Thêm Chủ đề con");
  expect(texts).toContain("Nhánh tập trung");
  const barBox = await bar.boundingBox();
  if (!barBox) throw new Error("floatbar missing");
  expect(barBox.x).toBeGreaterThanOrEqual(0);
  expect(barBox.x + barBox.width).toBeLessThanOrEqual(360);
  // One row: every floatbar button shares (nearly) the same vertical centre.
  const centers = await bar.locator("> button, .km-popwrap > button").evaluateAll((els) =>
    els.map((el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; }),
  );
  const spread = Math.max(...centers) - Math.min(...centers);
  expect(spread).toBeLessThanOrEqual(4);
});

test("ADR 0104 slice 1: 360px dock labels never break mid-word", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 844 });
  await page.goto("/");
  await expect(page.locator(".km-dock")).toBeVisible();
  const labels = await page.locator(".km-dock .km-docklab").evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return {
        text: el.textContent?.trim() ?? "",
        height: r.height,
        lineHeight: parseFloat(cs.lineHeight) || r.height,
        overflowWrap: cs.overflowWrap,
      };
    }).filter((l) => l.text.length > 0),
  );
  expect(labels.length).toBeGreaterThan(0);
  for (const label of labels) {
    expect(label.overflowWrap, label.text).not.toBe("anywhere");
    // At most two lines of label text at 360px.
    expect(label.height, label.text).toBeLessThanOrEqual(label.lineHeight * 2 + 2);
  }
});
