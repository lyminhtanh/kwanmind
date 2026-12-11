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
  // Node 11 appears/disappears between locator calls in CI at 360px (re-render
  // during first-open Fit), so poll: each round measures + dispatches atomically
  // in one evaluate when the node is present, until the floatbar shows labels.
  const bar = page.locator(".km-floatbar");
  await expect
    .poll(
      async () => {
        const selected = await page.evaluate(() => {
          const el = document.querySelector('[data-node-id="11"]');
          if (!el) return false;
          const r = el.getBoundingClientRect();
          if (r.width === 0) return false;
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          el.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 91, clientX: cx, clientY: cy, bubbles: true, pointerType: "touch" }));
          el.dispatchEvent(new PointerEvent("pointerup", { pointerId: 91, clientX: cx, clientY: cy, bubbles: true, pointerType: "touch" }));
          return true;
        });
        if (!selected) return 0;
        return bar.locator(".km-docklab").count().catch(() => 0);
      },
      { timeout: 20000, intervals: [500] },
    )
    .toBeGreaterThanOrEqual(3);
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
