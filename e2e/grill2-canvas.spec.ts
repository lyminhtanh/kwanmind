import { expect, test } from "@playwright/test";

// ADR 0146 (grill2-canvas): (1) labelled Sửa in the selected-topic floatbar
// is the primary touch edit path (>=48px, word label); (2) the inline editor
// counter-scales above 100% zoom and stays fully on-screen at max zoom;
// (3) a search/palette pick jumps+selects the topic WITHOUT opening the
// detail sheet (rail).

const SHOT = "docs/audits/grill2-canvas-2026-12-15";

// Dev-server runs can surface the "Thay đổi gần đây" dialog (seed stamp is
// for the built server); dismiss any blocking helpwrap dialog after load.
async function dismissBlockingDialog(page: import("@playwright/test").Page) {
  // The recent-changes dialog reveals asynchronously; poll for it, then close.
  for (let i = 0; i < 30; i++) {
    const dlg = page.getByRole("dialog", { name: "Thay đổi gần đây" });
    if (await dlg.count()) {
      await dlg.getByRole("button", { name: "Đóng" }).first().click().catch(() => {});
      await page.waitForTimeout(300);
      break;
    }
    await page.waitForTimeout(500);
  }
  const skipAll = page.getByRole("button", { name: /Skip all|Bỏ qua tất cả/ }).first();
  if (await skipAll.count()) { await skipAll.click().catch(() => {}); await page.waitForTimeout(300); }
}

async function tapNode(page: import("@playwright/test").Page, id: string) {
  await expect(page.locator(`[data-node-id="${id}"]`)).toBeVisible();
  const box = await page.locator(`[data-node-id="${id}"]`).boundingBox();
  if (!box) throw new Error(`node ${id} missing`);
  await page.evaluate(
    (a) => {
      const el = document.querySelector(`[data-node-id="${a.id}"]`) as HTMLElement;
      el.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 91, clientX: a.x, clientY: a.y, bubbles: true, pointerType: "touch" }));
      el.dispatchEvent(new PointerEvent("pointerup", { pointerId: 91, clientX: a.x, clientY: a.y, bubbles: true, pointerType: "touch" }));
    },
    { id, x: box.x + box.width / 2, y: box.y + box.height / 2 },
  );
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
    localStorage.setItem("kwanmind.easyRead", "on");
  });
});

test("touch: tap selects + floatbar shows labelled Sửa >=48px; tapping Sửa opens the editor", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await dismissBlockingDialog(page);
  for (let i = 0; i < 5 && (await page.locator(".km-rail").count()); i++) {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
  }
  await tapNode(page, "2");
  const sua = page.locator(".km-floatbar .km-float-edit");
  await expect(sua).toBeVisible();
  await expect(sua).toContainText(/Sửa chữ|Edit text/);
  const box = await sua.boundingBox();
  expect(box, "Sửa button box").not.toBeNull();
  expect(box!.height).toBeGreaterThanOrEqual(48);
  expect(box!.width).toBeGreaterThanOrEqual(48);
  await page.screenshot({ path: `${SHOT}/touch-floatbar-sua.png` });
  await sua.click();
  await expect(page.locator(".km-node .edit")).toBeVisible();
});

test("high zoom: editor bounding rect fully inside viewport at max manual zoom", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.goto("/");
  await dismissBlockingDialog(page);
  const node = page.locator('[data-node-id="2"]');
  await expect(node).toBeVisible();
  await node.click();
  const box = await node.boundingBox();
  if (!box) throw new Error("node missing");
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  const wheel = (dy: number) =>
    page.evaluate(
      (a) => {
        document.querySelector(".km-stage")?.dispatchEvent(
          new WheelEvent("wheel", { deltaY: a.d, ctrlKey: true, clientX: a.x, clientY: a.y, bubbles: true, cancelable: true }),
        );
      },
      { d: dy, x: cx, y: cy },
    );
  for (let i = 0; i < 14; i++) { await wheel(-200); await page.waitForTimeout(120); }
  await page.waitForTimeout(400);
  await dismissBlockingDialog(page);
  await page.locator('[data-node-id="2"]').dblclick();
  const editor = page.locator(".km-node .edit");
  await expect(editor).toBeVisible();
  await page.waitForTimeout(400);
  const stage = await page.locator(".km-stage").boundingBox();
  const rect = await editor.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
  });
  expect(rect.width).toBeGreaterThan(0);
  expect(rect.left).toBeGreaterThanOrEqual(stage!.x - 1);
  expect(rect.right).toBeLessThanOrEqual(stage!.x + stage!.width + 1);
  expect(rect.top).toBeGreaterThanOrEqual(stage!.y - 1);
  expect(rect.bottom).toBeLessThanOrEqual(stage!.y + stage!.height + 1);
  await page.screenshot({ path: `${SHOT}/high-zoom-edit-box.png` });
});

test("search pick jumps+selects topic without opening the detail sheet", async ({ page }) => {
  await page.goto("/");
  await dismissBlockingDialog(page);
  // Open the detail sheet explicitly, then pick via palette search and prove it closed.
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  await expect(page.locator(".km-rail")).toBeVisible();
  await page.keyboard.press("Control+k");
  await page.getByRole("textbox", { name: "Tìm lệnh" }).fill("The North");
  await page.locator(".km-paletteitem", { hasText: "The North" }).first().click();
  await expect(page.locator('[data-node-id="2"].sel')).toHaveCount(1);
  await expect(page.locator(".km-rail")).toBeHidden(); // NotePanel stays mounted, CSS-hidden when closed
  await page.screenshot({ path: `${SHOT}/search-pick-no-sheet.png` });
});
