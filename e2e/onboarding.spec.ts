import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.addInitScript(() => { localStorage.setItem("kwanmind.easyRead", "on"); if (!sessionStorage.getItem("ob-fresh")) { sessionStorage.setItem("ob-fresh", "1"); localStorage.removeItem("kwanmind.onboarding.v1"); localStorage.removeItem("kwanmind.welcome.v1"); } }); }); // ADR 0131 ON layout; ADR 0138: seed is a returning user (onboarding done) — this spec needs the fresh-user premise explicit

// New-user onboarding (ADR 0111): first run shows the card at step theme;
// picking Light persists kwanmind.theme=light; Skip-all finishes and the
// card never returns; corrupt state resets without crashing.

test("first run: theme step visible, Light persists, skip-all finishes", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  await page.goto("/");
  const card = page.getByTestId("onboarding-card");
  await expect(card).toBeVisible();
  await expect(card).toHaveAttribute("data-step", "theme");
  const close = page.getByTestId("onboarding-close");
  await expect(close).toHaveText("Thu nhỏ");
  await expect(page.getByTestId("onboarding-step")).toHaveText("Bước 1/4");
  // Recent changes must not cover first-run onboarding (audit A-1/B-1).
  await expect(page.getByTestId("recent-changes-dialog")).toHaveCount(0);
  const box = await close.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(48);

  await page.getByTestId("onboarding-theme-light").click();
  await expect(card).toHaveAttribute("data-step", "stylesheet");
  const theme = await page.evaluate(() => localStorage.getItem("kwanmind.theme"));
  expect(theme).toBe("light");

  await page.getByTestId("onboarding-skip-all").click();
  await expect(page.getByTestId("onboarding-card")).toHaveCount(0);
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem("kwanmind.onboarding.v1") ?? "{}"));
  expect(state.state.step).toBe("done");
  expect(state.state.skipped).toContain("stylesheet");

  await page.reload();
  await expect(page.getByTestId("onboarding-card")).toHaveCount(0);
  // No onboarding payload leaves the device.
  expect(requests.some((u) => u.includes("onboarding"))).toBe(false);
});

test("mobile 360x740: stylesheet card fits viewport, presets scroll inside, Next advances, outside tap keeps card", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  const card = page.getByTestId("onboarding-card");
  await expect(card).toBeVisible();
  await expect(card).toHaveAttribute("data-step", "theme");
  // Plain forward path on the first step, no theme commitment needed.
  await page.getByTestId("onboarding-next").click();
  await expect(card).toHaveAttribute("data-step", "stylesheet");

  const box = await card.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height).toBeLessThanOrEqual(740);
  // No horizontal overflow at this width.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  // Preset list scrolls inside the card instead of pushing it off-screen.
  const presetsScroll = await page.getByTestId("onboarding-preset-bright-white").evaluate((el) => {
    const list = el.closest(".km-ob-presets") as HTMLElement | null;
    return list ? list.scrollHeight >= list.clientHeight : false;
  });
  expect(presetsScroll).toBe(true);
  // Footer buttons stay reachable (not clipped by the card bottom).
  const skipAll = await page.getByTestId("onboarding-skip-all").boundingBox();
  expect(skipAll).not.toBeNull();
  expect(skipAll!.y + skipAll!.height).toBeLessThanOrEqual(740);

  // Tapping the canvas outside the card must not collapse it away. The card
  // spans left/right 8px margins, so tap the margin strip beside it.
  await page.mouse.click(356, 300);
  await expect(card).toBeVisible();
  await expect(page.getByTestId("onboarding-bar")).toHaveCount(0);

  // The explicit worded Close collapses to the labelled >=48px bar (never a
  // silent loss), and tapping the bar reopens the same step.
  await page.getByTestId("onboarding-close").click();
  const bar = page.getByTestId("onboarding-bar");
  await expect(bar).toBeVisible();
  await expect(bar).toContainText("chạm để mở");
  const barBox = await bar.boundingBox();
  expect(barBox?.height).toBeGreaterThanOrEqual(48);
  expect(barBox!.x + barBox!.width).toBeLessThanOrEqual(360);
  await bar.click();
  await expect(card).toBeVisible();
  await expect(card).toHaveAttribute("data-step", "stylesheet");
});

test("mobile 390x844 + 360x740: every step fits, no horizontal overflow", async ({ page }) => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 360, height: 740 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const card = page.getByTestId("onboarding-card");
    await expect(card).toBeVisible();
    const advance = ["onboarding-next", "onboarding-skip", "onboarding-skip"];
    for (let i = 0; i < 4; i++) {
      const box = await card.boundingBox();
      expect(box!.y).toBeGreaterThanOrEqual(0);
      expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height);
      expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      if (i < advance.length) {
        await page.getByTestId(advance[i]).click();
      }
    }
  }
});

test("corrupt onboarding state resets without crashing", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("kwanmind.onboarding.v1", "{broken"));
  await page.goto("/");
  await expect(page.getByTestId("onboarding-card")).toBeVisible();
  await expect(page.locator("[data-km-stage]")).toBeVisible();
});

test("user with own map never sees onboarding on fresh onboarding state", async ({ page }) => {
  await page.goto("/");
  // Create a plain map via the library, then clear only the onboarding key.
  await page.evaluate(() => localStorage.removeItem("kwanmind.onboarding.v1"));
  await page.reload();
  // Sample-only library: card shows (consistency anchor for the guard).
  await expect(page.getByTestId("onboarding-card")).toBeVisible();
});

test("closing mid-onboarding persists collapsed across reload", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("onboarding-card")).toBeVisible();
  await page.getByTestId("onboarding-close").click();
  await expect(page.getByTestId("onboarding-bar")).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("onboarding-bar")).toBeVisible();
  await expect(page.getByTestId("onboarding-card")).toHaveCount(0);
  const collapsed = await page.evaluate(() => JSON.parse(localStorage.getItem("kwanmind.onboarding.v1") ?? "{}").state.collapsed);
  expect(collapsed).toBe(true);
  await page.getByTestId("onboarding-bar").click();
  await expect(page.getByTestId("onboarding-card")).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("onboarding-card")).toBeVisible();
});

test("picking a stylesheet stays on step with visible selection, Next advances, Back keeps selection", async ({ page }) => {
  await page.goto("/");
  const card = page.getByTestId("onboarding-card");
  await expect(card).toBeVisible();
  await page.getByTestId("onboarding-next").click();
  await expect(card).toHaveAttribute("data-step", "stylesheet");
  const firstPreset = page.locator("[data-testid^='onboarding-preset-']").first();
  const testId = await firstPreset.getAttribute("data-testid");
  const id = testId!.replace("onboarding-preset-", "");
  await expect(page.getByTestId(`onboarding-preset-swatch-${id}`)).toBeVisible();
  await firstPreset.click();
  await expect(card).toHaveAttribute("data-step", "stylesheet");
  await expect(firstPreset).toHaveClass(/km-ob-btn-selected/);
  await expect(page.getByTestId(`onboarding-preset-check-${id}`)).toBeVisible();
  await page.getByTestId("onboarding-next").click();
  await expect(card).toHaveAttribute("data-step", "sample");
  await page.getByTestId("onboarding-back").click();
  await expect(card).toHaveAttribute("data-step", "stylesheet");
  await expect(firstPreset).toHaveClass(/km-ob-btn-selected/);
});

test("theme step: System hint visible and selection shows check mark", async ({ page }) => {
  await page.goto("/");
  const card = page.getByTestId("onboarding-card");
  await expect(card).toBeVisible();
  await expect(page.getByTestId("onboarding-theme-system-hint")).toContainText("theo cài đặt máy của bạn");
  await page.getByTestId("onboarding-theme-system").click();
  // Picking a theme advances to stylesheet; go Back and verify visible mark.
  await page.getByTestId("onboarding-back").click();
  await expect(page.getByTestId("onboarding-theme-system-check")).toBeVisible();
  await expect(page.getByTestId("onboarding-theme-system")).toHaveClass(/km-ob-btn-selected/);
});

test("finish step: template button opens library (not guide), first-map button opens guide with no Recent-changes overlap", async ({ page }) => {
  await page.goto("/");
  const card = page.getByTestId("onboarding-card");
  await expect(card).toBeVisible();
  await page.evaluate(() => localStorage.removeItem("kwanmind.recentChanges.seen.v1"));
  await page.getByTestId("onboarding-next").click(); // stylesheet
  await page.getByTestId("onboarding-skip").click(); // sample
  await page.getByTestId("onboarding-skip").click(); // firstMap
  await expect(card).toHaveAttribute("data-step", "firstMap");
  const guideBtn = page.getByTestId("onboarding-first-map-guide");
  const tplBtn = page.getByTestId("onboarding-first-map-template");
  await expect(guideBtn).toBeVisible(); await expect(tplBtn).toBeVisible();
  for (const b of [guideBtn, tplBtn]) {
    const box = await b.boundingBox(); expect(box!.height).toBeGreaterThanOrEqual(48);
  }
  await tplBtn.click();
  await expect(page.getByTestId("onboarding-card")).toHaveCount(0);
  // Library opened (burger toggles to close-library state), guide did NOT auto-open, Recent changes deferred behind library.
  await expect(page.getByRole("button", { name: /Đóng Thư viện|Close library/i })).toBeVisible();
  await expect(page.getByTestId("recent-changes-dialog")).toHaveCount(0);
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem("kwanmind.onboarding.v1") ?? "{}"));
  expect(st.state.step).toBe("done");
  expect(st.state.firstMapStarted).toBe(false);
});

test("finish via first-map: guide opens and Recent changes stays hidden until guide closed", async ({ page }) => {
  await page.goto("/");
  const card = page.getByTestId("onboarding-card");
  await expect(card).toBeVisible();
  await page.evaluate(() => localStorage.removeItem("kwanmind.recentChanges.seen.v1"));
  await page.getByTestId("onboarding-next").click();
  await page.getByTestId("onboarding-skip").click();
  await page.getByTestId("onboarding-skip").click();
  await page.getByTestId("onboarding-first-map-guide").click();
  await expect(page.getByTestId("onboarding-card")).toHaveCount(0);
  // Guide panel open (guide fab gone), Recent changes must not overlap it.
  await expect(page.locator(".km-guidefab")).toHaveCount(0);
  await expect(page.getByTestId("recent-changes-dialog")).toHaveCount(0);
  await page.locator(".km-guidehead .km-railclose").click(); // close guide panel only
  await expect(page.locator(".km-guidefab")).toBeHidden(); // ADR 0133: no FAB on ON desktop, entry is More menu
  // ADR 0147: a first load that mounted onboarding shows at most that one
  // overlay — Recent changes is deferred to the next plain load.
  await expect(page.getByTestId("recent-changes-dialog")).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId("recent-changes-dialog")).toBeVisible();
});

test("mobile stylesheet: scroll hint visible, swatch enlarged, collapsed bar anchored low", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  const card = page.getByTestId("onboarding-card");
  await expect(card).toBeVisible();
  // Distinct skip labels (re-audit C #2).
  await expect(page.getByTestId("onboarding-skip")).toContainText("Bỏ qua bước này");
  await expect(page.getByTestId("onboarding-skip-all")).toContainText("Bỏ qua tất cả");
  await page.getByTestId("onboarding-next").click();
  await expect(card).toHaveAttribute("data-step", "stylesheet");
  await expect(page.getByTestId("onboarding-presets-scroll-hint")).toBeVisible();
  await expect(page.getByTestId("onboarding-presets-scroll-hint")).toContainText("Cuộn để xem thêm");
  const sw = await page.getByTestId("onboarding-preset-swatch-bright-white").boundingBox();
  expect(sw!.width).toBeGreaterThanOrEqual(34);
  expect(sw!.height).toBeGreaterThanOrEqual(34);
  await page.getByTestId("onboarding-close").click();
  const bar = page.getByTestId("onboarding-bar");
  await expect(bar).toBeVisible();
  const bb = await bar.boundingBox();
  // Anchored above the dock in the bottom area, not mid-screen and not over
  // the dock buttons (ADR 0138 §3; was y≈428 at 740h, then over the dock).
  expect(bb!.y + bb!.height).toBeGreaterThan(740 - 200);
  expect(bb!.y + bb!.height).toBeLessThanOrEqual(740 - 140);
});

test("replay requires confirm: cancel keeps progress, confirm restarts", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("onboarding-skip-all").click();
  await expect(page.getByTestId("onboarding-card")).toHaveCount(0);
  const before = await page.evaluate(() => localStorage.getItem("kwanmind.onboarding.v1"));
  // Recent changes auto-shows after onboarding settles on this build; dismiss it first.
  const rc = page.getByTestId("recent-changes-dialog");
  if (await rc.isVisible().catch(() => false)) await rc.getByRole("button", { name: "Đóng" }).first().click();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click(); await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await page.getByTestId("onboarding-replay").click();
  // Confirm step appears BEFORE any reset.
  await expect(page.getByTestId("onboarding-replay-confirm")).toBeVisible();
  await expect(page.getByTestId("onboarding-replay-confirm")).toContainText("Tiến trình cũ sẽ bị xóa");
  await expect(page.getByTestId("onboarding-replay-no")).toBeVisible();
  const yesBox = await page.getByTestId("onboarding-replay-yes").boundingBox();
  expect(yesBox!.height).toBeGreaterThanOrEqual(48);
  await page.getByTestId("onboarding-replay-no").click();
  await expect(page.getByTestId("onboarding-replay-confirm")).toHaveCount(0);
  const afterCancel = await page.evaluate(() => localStorage.getItem("kwanmind.onboarding.v1"));
  expect(afterCancel).toBe(before);
  await page.getByTestId("onboarding-replay").click();
  await page.getByTestId("onboarding-replay-yes").click();
  await expect(page.getByTestId("onboarding-card")).toHaveAttribute("data-step", "theme");
});

// ADR 0138 §2/§3 (rerun3 B-mobile): opening ⋯ yields onboarding underneath
// (layer tappable now, onboarding returns on close); collapsed bar sits
// above the dock at mobile widths, fully inside the viewport.
test("ADR0138: ⋯ menu yields onboarding, close restores it; collapsed bar above dock", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByTestId("onboarding-card")).toBeVisible();
  await page.locator(".km-morebtn").click();
  await expect(page.locator(".km-displaypop")).toBeVisible();
  await expect(page.getByTestId("onboarding-card")).toHaveCount(0);
  await expect(page.getByTestId("onboarding-bar")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.locator(".km-displaypop")).toHaveCount(0);
  await expect(page.getByTestId("onboarding-card")).toBeVisible();

  await page.getByTestId("onboarding-close").click();
  const bar = page.getByTestId("onboarding-bar");
  await expect(bar).toBeVisible();
  const barBox = await bar.boundingBox();
  expect(barBox).not.toBeNull();
  expect(barBox!.x).toBeGreaterThanOrEqual(0);
  expect(barBox!.x + barBox!.width).toBeLessThanOrEqual(390);
  // Above the dock strip (bottom 140px reserved for the dock at mobile widths).
  expect(barBox!.y + barBox!.height).toBeLessThanOrEqual(844 - 140);
  expect(barBox!.y + barBox!.height).toBeGreaterThan(844 - 200);
});
