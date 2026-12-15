import { expect, test } from "@playwright/test";

// Stylesheet preset preview (ADR 0102 §4/§6.1): every preset previews as a
// mini-map painted from its own data (canvas bg, root + 3 branch nodes,
// default shape), and the full preset name is never truncated — at 360px
// the list is one column. Theme stays independent (ADR 0102 §4): choosing
// a dark preset while Theme is explicit-light must NOT flip the chrome.

test.use({ viewport: { width: 360, height: 740 } });

test("360px: preset names untruncated, previews painted from preset data, Theme explicit-light untouched by preset pick", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.easyRead", "on"); localStorage.setItem("kwanmind.theme", "light");
    localStorage.setItem("kwanmind.canvasStyles.v1", JSON.stringify({ v: 1, selected: "bright-white", styles: [] }));
  });
  await page.goto("/");
  await page.locator(".km-morebtn").click();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await expect(page.locator(".km-displaypop")).toBeVisible();

  // Dark preset preview really paints its dark canvas even in a light theme.
  const night = page.getByTestId("preset-preview-night");
  await expect(night).toBeVisible();
  await expect(night).toHaveAttribute("data-preset-bg", "#10151c");
  const probe = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="preset-preview-night"]') as HTMLElement;
    const root = el.querySelector(".km-sheet-rootnode") as HTMLElement;
    const leaves = [...el.querySelectorAll(".km-sheet-leafnode")] as HTMLElement[];
    return {
      bg: getComputedStyle(el).backgroundColor,
      shape: el.dataset.presetShape,
      leafCount: leaves.length,
      leafBg: getComputedStyle(leaves[0]).backgroundColor,
      rootBorder: getComputedStyle(root).borderTopColor,
    };
  });
  expect(probe.bg).toBe("rgb(16, 21, 28)"); // #10151c
  expect(probe.shape).toBe("rounded");
  expect(probe.leafCount).toBe(3);
  expect(probe.leafBg).toBe("rgb(27, 36, 48)"); // night nodeBg #1b2430
  expect(probe.rootBorder).toBe("rgb(88, 196, 162)"); // night root #58c4a2

  // Every preset's full VI name renders unwrapped by CSS (no ellipsis clip):
  // the name element's scrollWidth must not exceed its clientWidth.
  const names = await page.evaluate(() => {
    const els = [...document.querySelectorAll(".km-sheet .km-stage-name")] as HTMLElement[];
    return els.map((e) => ({
      text: e.textContent?.trim(),
      clipped: e.scrollWidth > e.clientWidth + 1,
      height: e.getBoundingClientRect().height,
    }));
  });
  expect(names.length).toBe(16); // ADR 0107: 10 original + 6 designer presets
  for (const n of names) {
    expect(n.text, n.text ?? "").toBeTruthy();
    expect(n.clipped, `clipped: ${n.text}`).toBe(false);
    expect(n.height).toBeGreaterThan(0);
  }
  // Longest name present in full.
  expect(names.some((n) => n.text?.startsWith("Tương phản cao"))).toBe(true);

  // ADR 0102 §4: picking the dark preset while Theme is explicit Sáng must
  // leave the chrome light — canvas goes dark, app shell does not. Set the
  // explicit light Theme through the UI first.
  await page.locator(".km-displaypop").getByRole("button", { name: "Sáng", exact: true }).click();
  await page.getByRole("button", { name: /Đêm \/ Night/ }).click();
  await expect(page.getByRole("button", { name: /Đêm \/ Night/ })).toHaveAttribute("aria-pressed", "true");
  const after = await page.evaluate(() => ({
    theme: document.documentElement.dataset.theme ?? null,
    stored: localStorage.getItem("kwanmind.theme"),
    headerBg: getComputedStyle(document.querySelector(".km-top")!).backgroundColor,
  }));
  // Chrome stays light (light theme = no dark dataset / white header bg).
  expect(after.theme).not.toBe("dark");
  expect(after.stored).toBe("light");
  expect(after.headerBg).toBe("rgb(255, 255, 255)");
});
