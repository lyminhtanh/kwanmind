import { expect, test } from "@playwright/test";

// ADR 0104 §7 lát CTA-2: segmented groups (dock detail level in the "…" popover
// and friends) follow the Kwantalk filter-pill hierarchy — exactly ONE selected
// pill per group (dark --ink/--bg), the rest light --chip/--muted pills. Every
// pill stays >= --control-min (48px) with a single-line, unbroken label at 360px,
// and switching the selection moves the single .on instead of stacking two.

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

test("CTA-2: 360px segmented in dock popover has exactly one dark selected pill, all pills >=48px one-line", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  const dock = page.locator(".km-dock-narrow");
  await expect(dock).toBeVisible();
  await dock.locator(".km-dock-more > button").click();
  const pop = page.locator(".km-zoompop");
  await expect(pop).toBeVisible();

  const seg = pop.locator(".km-seg[role='group'][aria-label='Chi tiết tối đa']");
  await expect(seg).toBeVisible();

  const probe = await seg.evaluate((segEl) => {
    const mk = (bg: string, color: string) => {
      const p = document.createElement("span");
      p.style.background = bg;
      p.style.color = color;
      segEl.appendChild(p);
      const cs = getComputedStyle(p);
      const out = { bg: cs.backgroundColor, fg: cs.color };
      p.remove();
      return out;
    };
    const ink = mk("var(--ink)", "var(--ink)");
    const chip = mk("var(--chip)", "var(--chip)");
    const muted = mk("var(--muted)", "var(--muted)");
    const bgTok = mk("var(--bg)", "var(--bg)");
    const buttons = [...segEl.querySelectorAll("button")];
    return {
      inkBg: ink.bg,
      chipBg: chip.bg,
      mutedFg: muted.fg,
      bgFg: bgTok.fg,
      pills: buttons.map((b) => {
        const cs = getComputedStyle(b);
        const r = b.getBoundingClientRect();
        return {
          text: b.textContent?.trim() ?? "",
          on: b.classList.contains("on"),
          pressed: b.getAttribute("aria-pressed"),
          bg: cs.backgroundColor,
          fg: cs.color,
          w: r.width,
          h: r.height,
          lh: parseFloat(cs.lineHeight) || r.height,
          sw: b.scrollWidth,
          cw: b.clientWidth,
          ow: cs.overflowWrap,
          ws: cs.whiteSpace,
        };
      }),
    };
  });

  expect(probe.pills.map((p) => p.text)).toEqual(expect.arrayContaining(["Gọn", "Chi tiết", "Đầy đủ"]));
  const selected = probe.pills.filter((p) => p.on);
  expect(selected, "exactly one selected pill").toHaveLength(1);
  expect(selected[0].pressed).toBe("true");
  expect(selected[0].bg).toBe(probe.inkBg);
  expect(selected[0].fg).toBe(probe.bgFg);
  for (const p of probe.pills) {
    expect(p.w, p.text).toBeGreaterThanOrEqual(48);
    expect(p.h, p.text).toBeGreaterThanOrEqual(48);
    expect(p.ws, p.text).toBe("nowrap");
    expect(p.ow, p.text).not.toBe("anywhere");
    expect(p.sw, p.text).toBeLessThanOrEqual(p.cw + 1);
    // One line: nowrap + no horizontal clipping already proves the label did
    // not wrap; the box height is the 48px touch target, not stacked lines.
    expect(p.ws, p.text).toBe("nowrap");
    if (!p.on) {
      expect(p.bg, p.text).toBe(probe.chipBg);
      expect(p.fg, p.text).toBe(probe.mutedFg);
      expect(p.pressed).toBe("false");
    }
  }

  // Switching moves the single dark pill; the detail level still applies.
  const other = probe.pills.find((p) => !p.on)!;
  await seg.locator("button", { hasText: other.text }).click();
  await expect(seg.locator("button.on")).toHaveCount(1);
  await expect(seg.locator("button.on")).toHaveText(other.text);
  await expect(seg.locator("button.on")).toHaveAttribute("aria-pressed", "true");
});
