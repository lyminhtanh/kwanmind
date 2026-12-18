import { expect, test } from "@playwright/test";

// ADR 0104 §7 lát CTA-1: floatbar uses the Kwantalk-style 4-tier CTA hierarchy.
// Exactly ONE dark Primary pill in the floatbar — "Sửa chữ" (icon+label
// on one line, never wrapping at 360px) — every other action is a chip
// Secondary, the ⋯ popwrap keeps its icon-only style. Anchor/flip/pan-dim
// from slice 2 must keep the bar off the selected node's click centre.

test.beforeEach(async ({ page }) => {

  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.recentChanges.seen.v1", JSON.stringify({ stamp: "1.4.1" }));
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
});

test("CTA-1: 360px floatbar has exactly one dark pill (Sửa chữ), one-line label, node centre clickable", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 844 });
  await page.goto("/");
  await page.locator(".km-dock").getByRole("button", { name: /Vừa khung|Fit/ }).click();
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
        return bar.locator("> button").count().catch(() => 0);
      },
      { timeout: 20000, intervals: [500] },
    )
    .toBeGreaterThanOrEqual(2);

  const state = await bar.evaluate((barEl) => {
    const ink = getComputedStyle(barEl).getPropertyValue("--ink").trim();
    const bg = getComputedStyle(barEl).getPropertyValue("--bg").trim();
    // Resolve the token values to rgb() via a probe so we can compare computed backgrounds.
    const probe = document.createElement("span");
    probe.style.background = "var(--ink)";
    probe.style.color = "var(--bg)";
    barEl.appendChild(probe);
    const pcs = getComputedStyle(probe);
    const inkRgb = pcs.backgroundColor;
    const bgRgb = pcs.color;
    probe.remove();
    const buttons = [...barEl.querySelectorAll(":scope > button, :scope .km-popwrap > button")].filter((b) => b.getClientRects().length > 0);
    const dark = buttons.filter((b) => getComputedStyle(b).backgroundColor === inkRgb);
    const primary = barEl.querySelector("button.km-float-primary");
    const label = primary?.querySelector(".km-docklab");
    const lr = label?.getBoundingClientRect();
    const lcs = label ? getComputedStyle(label) : null;
    const minTouch = ink === "" || bg === "" ? 0 : Math.min(...buttons.map((b) => { const r = b.getBoundingClientRect(); return Math.min(r.width, r.height); }));
    return {
      darkCount: dark.length,
      darkIsPrimary: dark.length === 1 && dark[0] === primary,
      primaryText: primary?.textContent?.replace(/\s+/g, " ").trim() ?? "",
      primaryColor: primary ? getComputedStyle(primary).color : "",
      bgRgb,
      labelWhiteSpace: lcs?.whiteSpace ?? "",
      labelHeight: lr?.height ?? 0,
      labelLineHeight: lcs ? parseFloat(lcs.lineHeight) || 0 : 0,
      labelScrollWidth: label?.scrollWidth ?? 0,
      labelClientWidth: label?.clientWidth ?? 0,
      minTouch,
      buttonCount: buttons.length,
    };
  });
  expect(state.darkCount, "exactly one dark pill").toBe(1);
  expect(state.darkIsPrimary, "the dark pill is Sửa chữ").toBe(true);
  expect(state.primaryText).toContain("Sửa chữ");
  expect(state.primaryColor).toBe(state.bgRgb);
  // Primary label: one line, nowrap, not wrapped/broken at 360px.
  expect(state.labelWhiteSpace).toBe("nowrap");
  expect(state.labelHeight).toBeLessThanOrEqual(state.labelLineHeight + 2);
  expect(state.labelScrollWidth).toBeLessThanOrEqual(state.labelClientWidth + 1);
  // Every floatbar button keeps the 48px touch floor.
  expect(state.minTouch).toBeGreaterThanOrEqual(48);

  // Hit-test: the selected node's centre point must not be covered by any
  // floatbar button (slice-2 anchoring preserved with the wider primary pill).
  const hit = await page.evaluate(() => {
    const node = document.querySelector('[data-node-id="11"]');
    const barEl = document.querySelector(".km-floatbar");
    if (!node || !barEl) return { covered: true };
    const r = node.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const top = document.elementFromPoint(cx, cy);
    return { covered: !!top && !!barEl.contains(top), topTag: top?.tagName ?? "", nodeW: r.width, nodeH: r.height };
  });
  expect(hit.covered, `floatbar covers node centre (top=${hit.topTag})`).toBe(false);
});
