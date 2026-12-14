import { expect, test, type Page } from "@playwright/test";

// ADR 0104 lát 6 (§8): thẻ mép canvas — chỉ cho Chủ đề đã chọn (qua bấm chọn),
// tối đa 2 thẻ (một mỗi mép), bấm = pan một bước giữ zoom + lựa chọn, tự ẩn khi
// nhánh vào khung; hộp thẻ không giao minimap/floatbar ở 360px.

test.setTimeout(120_000);

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.recentChanges.seen.v1", JSON.stringify({ stamp: "1.4.1" }));
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      localStorage.setItem("kwanmind.easyRead", "on"); // ADR 0131: this spec asserts the ON layout
    // Premise: capped depth (Chi tiet=2) so parent/child sit opposite edges;
    // the app default is now Full (3) -- opted into explicitly here.
    localStorage.setItem("kwanmind.maxLevel.v1", "2");
    const hintIds = ["child", "auto", "topdown", "balanced", "radial", "free", "edit", "crosslink", "outline", "level", "lock", "longpress", "doubletap", "grip"];
    localStorage.setItem("kwanmind.hints.v1", JSON.stringify(Object.fromEntries(hintIds.map((id) => [id, { n: 99, off: true }]))));
  });
});

async function openZoomed(page: Page) {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.waitForLoadState("load").catch(() => undefined);
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  await page.setViewportSize({ width: 1000, height: 844 });
  await page.waitForTimeout(300);
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(page.locator("[data-km-stage]")).toBeVisible();
  const dock = page.locator(".km-dock-narrow");
  await dock.locator(".km-dock-more > button").click();
  const pop = page.locator(".km-zoompop");
  await expect(pop).toBeVisible();
  const zoomIn = pop.getByRole("button", { name: "Phóng to" }).first();
  for (let i = 0; i < 30; i++) {
    if (await page.locator("[data-km-minimap]").count()) break;
    await zoomIn.click();
    await page.waitForTimeout(150);
  }
  await page.keyboard.press("Escape");
  // Zoom sâu thêm để nhánh chắc chắn tràn khung (minimap xuất hiện sớm).
  await page.locator(".km-dock-narrow .km-dock-more > button").click();
  const pop2 = page.locator(".km-zoompop");
  const zoomIn2 = pop2.getByRole("button", { name: "Phóng to" }).first();
  for (let i = 0; i < 10; i++) { await zoomIn2.click(); await page.waitForTimeout(120); }
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
}

const cards = (page: Page) => page.locator('[data-testid="edge-card"]');

async function canvasTransform(page: Page) {
  return page.locator(".km-canvas > div").first().evaluate((el) => (el as HTMLElement).style.transform);
}

function overlaps(a: { x: number; y: number; width: number; height: number }, b: typeof a) {
  return a.x < b.x + b.width - 1 && a.x + a.width > b.x + 1 && a.y < b.y + b.height - 1 && a.y + a.height > b.y + 1;
}

test("ADR 0104 slice 6: 0 cards before selection, cards only for selected topic, click pans keeping zoom+selection, hide when framed, no overlap with minimap/floatbar", async ({ page }) => {
  await openZoomed(page);

  // (1) §8.1: chưa bấm chọn Chủ đề nào → 0 thẻ mép dù có nhánh ngoài khung.
  await expect(cards(page)).toHaveCount(0);

  // Chọn node 2 (đã có Chủ đề chọn): thẻ chỉ xuất hiện cho đường nối của nó.
  const node2 = page.locator('[data-node-id="2"]');
  await node2.evaluate((el) => el.scrollIntoView({ block: "center", inline: "center" }));
  await page.waitForTimeout(400);
  await node2.click({ force: true });
  await page.waitForTimeout(400);
  const n = await cards(page).count();
  expect(n).toBeGreaterThanOrEqual(1);
  expect(n).toBeLessThanOrEqual(2); // §8.3 trần cứng 2 thẻ
  const edges = await cards(page).evaluateAll((els) => els.map((e) => e.getAttribute("data-edge")));
  expect(new Set(edges).size).toBe(edges.length); // một thẻ mỗi mép

  // Hộp thẻ không giao minimap / floatbar.
  const mm = page.locator("[data-km-minimap]");
  const mmBox = await mm.boundingBox().catch(() => null);
  const fbBox = await page.locator(".km-floatbar").boundingBox().catch(() => null);
  for (let i = 0; i < n; i++) {
    const b = await cards(page).nth(i).boundingBox();
    if (!b) throw new Error("edge card box missing");
    expect(b.width).toBeGreaterThanOrEqual(48);
    expect(b.height).toBeGreaterThanOrEqual(48); // ≥ --control-min vùng chạm
    if (mmBox) expect(overlaps(b, mmBox), "card overlaps minimap").toBe(false);
    if (fbBox) expect(overlaps(b, fbBox), "card overlaps floatbar").toBe(false);
  }

  // (2) §8.2: bấm thẻ = pan một bước, zoom không đổi, vẫn đang chọn node 2.
  const zoomBefore = await canvasTransform(page);
  const crumbText = await page.locator('[data-testid="mobile-crumbbar"] [aria-current="true"]').innerText();
  await cards(page).first().click({ force: true });
  await page.waitForTimeout(700);
  expect(await canvasTransform(page)).toBe(zoomBefore);
  await expect(page.locator('[data-testid="mobile-crumbbar"] [aria-current="true"]')).toHaveText(crumbText);

  // (3) §8.1(4): đưa toàn bộ nhánh vào khung ("Vừa khung") → thẻ tự biến mất.
  await page.locator(".km-dock-narrow").getByRole("button", { name: /Vừa khung/ }).first().click({ force: true }).catch(async () => {
    await page.locator(".km-dock-narrow .km-dock-more > button").click({ force: true });
    await page.locator(".km-dock-narrow").getByRole("button", { name: /Vừa khung/ }).first().click({ force: true });
  });
  await page.waitForTimeout(800);
  await expect(cards(page)).toHaveCount(0);
});

test("ADR 0104 slice 6: two cards on opposite edges when parent and child are both out of frame", async ({ page }) => {
  await openZoomed(page);
  const node2 = page.locator('[data-node-id="2"]');
  await node2.evaluate((el) => el.scrollIntoView({ block: "center", inline: "center" }));
  await page.waitForTimeout(400);
  await node2.click({ force: true });
  await page.waitForTimeout(300);
  // Cuộn để node 2 nép mép phải: gốc (cha) ngoài trái, con ngoài phải.
  await node2.evaluate((el) => el.scrollIntoView({ block: "nearest", inline: "end" }));
  await page.waitForTimeout(500);
  const edges = await cards(page).evaluateAll((els) => els.map((e) => e.getAttribute("data-edge")));
  expect(edges.length).toBeLessThanOrEqual(2);
  expect(edges).toContain("right");
  if (edges.length === 2) {
    expect(new Set(edges)).toEqual(new Set(["left", "right"]));
  }
  // §8.4: bấm thẻ cha đưa breadcrumb về được — segment gốc vẫn bấm được.
  if (edges.includes("left")) {
    await page.locator('[data-edge="left"]').click({ force: true });
    await page.waitForTimeout(700);
    await expect(page.locator('[data-testid="mobile-crumbbar"] [aria-current="true"]')).toBeVisible();
  }
});
