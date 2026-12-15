import { expect, test } from "@playwright/test";

// QA A lỗi 1-2 (2026-12-13): mobile double-tap must open the node editor (not be
// swallowed by drag/pan), a visible floatbar Edit button is the other touch path,
// and deleting a topic asks first — naming descendants below it — while Undo stays.
test.setTimeout(120_000);
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, browserName: "chromium" });

async function openCanvas(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    document.querySelectorAll(".km-helpwrap button, .km-welcome button").forEach((b) => {
      const t = (b as HTMLElement).innerText || "";
      if (/Đóng|Đã hiểu|Bắt đầu|Close|Got it/.test(t)) (b as HTMLElement).click();
    });
  });
  // Dismiss first-run onboarding (its card covers the centred node on mobile);
  // same pattern as mobile-m8-editor.spec.ts. Unrelated to node editing.
  await page.getByTestId("onboarding-skip-all").click({ timeout: 3000 }).catch(() => undefined);
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click({ timeout: 3000 }).catch(() => undefined);
  const node = page.locator('[data-node-id="3"]');
  await node.waitFor({ timeout: 15000 });
  await node.evaluate((el) => el.scrollIntoView({ block: "center", inline: "center" }));
  return node;
}

test("mobile: double-tap a node opens the editor; floatbar Sửa also opens it", async ({ page }) => {
  const node = await openCanvas(page);
  page.on("console", (m) => { if (process.env.PWDEBUG_CONSOLE) console.log("BROWSER", m.text()); });
  const box = await node.boundingBox();
  await page.touchscreen.tap(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.touchscreen.tap(box!.x + box!.width / 2, box!.y + box!.height / 2);
  const editor = page.locator(".km-node .edit, .km-editmodal textarea.edit");
  await expect(editor).toBeVisible({ timeout: 5000 });
  await page.screenshot({ path: process.env.QA_SHOT_DIR ? `${process.env.QA_SHOT_DIR}/mobile-double-tap-edit.png` : undefined }).catch(() => undefined);
  // Touch path: editor not keyboard-focused, so dismiss via its Hủy button.
  await page.getByRole("button", { name: "Hủy", exact: true }).click();
  await expect(editor).toBeHidden();
  // Alternate clear touch path: floatbar Edit button on the selected node.
  await node.tap();
  await page.locator(".km-floatbar").getByRole("button", { name: "Sửa Chủ đề" }).click();
  await expect(editor).toBeVisible();
  await page.getByRole("button", { name: "Hủy", exact: true }).click();
  await expect(editor).toBeHidden();
});

test("delete asks first (names descendants), cancel keeps, accept deletes, Undo restores", async ({ page }) => {
  const node = await openCanvas(page);
  await node.tap();
  await page.waitForTimeout(300);
  await page.locator(".km-floatbar").getByRole("button", { name: "Xem thêm" }).click().catch(async () => {
    await page.locator(".km-floatbar button").last().click();
  });
  const del = page.getByRole("menuitem", { name: /Xóa/ }).first();
  await expect(del).toBeVisible();
  let seen = "";
  page.once("dialog", async (d) => { seen = d.message(); await d.dismiss(); });
  await del.click();
  await expect.poll(() => seen).toContain("Chủ đề con bên dưới");
  await expect(page.locator('[data-node-id="3"]')).toBeVisible();
  // Accept path: node stays selected after cancel, Delete key re-asks.
  page.once("dialog", async (d) => { await d.accept(); });
  await page.locator('[data-node-id="3"]').focus().catch(() => undefined);
  await page.keyboard.press("Delete");
  await expect(page.locator('[data-node-id="3"]')).toBeHidden();
  await page.keyboard.press("Control+z"); // Undo restores (dock Hoàn tác sits under the floatbar here)
  await expect(page.locator('[data-node-id="3"]')).toBeVisible();
});
