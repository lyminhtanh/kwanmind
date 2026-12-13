import { expect, test } from "@playwright/test";

// QA A-canvas tái kiểm (2026-12-13): A7 touch-drag đổi cha trên mobile 360 —
// giữ chạm lâu mở menu ngữ cảnh rồi trượt phải kéo được node và tới bước hỏi
// xác nhận đổi cha (#515); A5/A8 phím desktop — Arrow di chuyển selection
// theo thứ tự đọc, Tab thêm con / Enter thêm cùng cấp không rơi vào ô nhập.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
    sessionStorage.setItem("seeded-welcome-seen", "1");
    const hintIds = ["child", "auto", "topdown", "balanced", "radial", "free", "edit", "crosslink", "outline", "level", "lock", "longpress", "doubletap", "grip"];
    localStorage.setItem("kwanmind.hints.v1", JSON.stringify(Object.fromEntries(hintIds.map((id) => [id, { n: 99, off: true }]))));
  });
});

const activeNodeId = (page: import("@playwright/test").Page) =>
  page.evaluate(() => document.activeElement?.getAttribute("data-node-id"));

test("keyboard: arrows move selection in reading order, Tab adds child, Enter adds sibling", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="1"]').click();
  await expect.poll(() => activeNodeId(page)).toBe("1");
  // Right: root -> first child. Down: reading order (preorder) next.
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => activeNodeId(page)).toBe("2");
  await page.waitForTimeout(300); // let the selection state settle before the next key
  const afterRight = await activeNodeId(page);
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(300);
  const afterDown = await activeNodeId(page);
  expect(afterDown).not.toBe(afterRight);
  expect(afterDown).not.toBeNull();
  await page.keyboard.press("ArrowUp");
  await page.waitForTimeout(300);
  await expect.poll(() => activeNodeId(page)).toBe(afterRight);
  // Tab adds a child (existing convention) instead of falling into a field.
  await page.locator(`[data-node-id="${afterRight}"]`).click();
  await page.keyboard.press("Tab");
  const editor = page.locator(".km-node .edit");
  await expect(editor).toBeVisible();
  await editor.fill("Con bằng phím Tab");
  await editor.press("Control+Enter");
  await expect(page.locator(".km-node").filter({ hasText: "Con bằng phím Tab" })).toBeVisible();
  // Enter on the selected node adds a same-level topic.
  await page.locator(`[data-node-id="${afterRight}"]`).click();
  await page.keyboard.press("Enter");
  await expect(page.locator(".km-node .edit")).toBeVisible();
  await page.locator(".km-node .edit").fill("Cùng cấp bằng phím Enter");
  await page.locator(".km-node .edit").press("Control+Enter");
  await expect(page.locator(".km-node").filter({ hasText: "Cùng cấp bằng phím Enter" })).toBeVisible();
});

test.describe("mobile touch drag", () => {
  test.use({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });

  test("hold then slide drags node to a new parent and asks to confirm (#515)", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const centerOf = (title: string) =>
      page.evaluate((t) => {
        const el = document.querySelector<HTMLElement>(`[data-node-id] .tx [title="${t}"]`) ?? document.querySelector<HTMLElement>(`span[title="${t}"]`);
        const node = el?.closest("[data-node-id]") as HTMLElement | null;
        if (!node) throw new Error(`node ${t} not found`);
        node.scrollIntoView({ block: "center", inline: "center" });
        const r = node.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }, title);
    const src = await centerOf("Phở");
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: src.x, y: src.y, id: 41 }] });
    // Hold still past the long-press delay: the context menu opens (QA repro).
    await page.waitForTimeout(700);
    await expect(page.locator("[data-ctxmenu]")).toBeVisible();
    // Slide toward Huế in steps: menu must close and the drag take over.
    const dst = await centerOf("Huế");
    const steps = 12;
    for (let i = 1; i <= steps; i++) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: src.x + ((dst.x - src.x) * i) / steps, y: src.y + ((dst.y - src.y) * i) / steps, id: 41 }],
      });
      await page.waitForTimeout(40);
    }
    await expect(page.locator("[data-ctxmenu]")).toBeHidden();
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    // Dropping on a new parent asks to confirm; cancel keeps the old parent.
    const dialog = page.getByTestId("move-confirm-dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Phở");
    await expect(dialog).toContainText("Huế");
    await dialog.getByRole("button", { name: "Hủy" }).click();
    await expect(dialog).toBeHidden();
  });
});
