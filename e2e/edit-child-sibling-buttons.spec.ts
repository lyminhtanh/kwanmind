import { expect, test } from "@playwright/test";

test.use({ hasTouch: true, isMobile: true });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
});

// Inline editor on touch: no multi-line keyboard hint inside the editor;
// Thêm Chủ đề con / Thêm Chủ đề cùng cấp commit the draft, create the topic
// and open its editor. The short guidance lives in the smartchip toast
// outside the editor (hintEdit).
test("mobile canvas editor: add-child and add-sibling buttons, no hint block inside", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  const node = page.locator('[data-node-id="2"]');
  await expect(node).toBeVisible();
  await node.dblclick();
  const editor = page.locator(".km-node .edit");
  await expect(editor).toBeVisible();
  await expect(page.locator(".km-node .km-ol-hint")).toHaveCount(0);
  await expect(editor).not.toHaveAttribute("aria-label", /Enter:/);

  const addChild = page.getByRole("button", { name: "Thêm Chủ đề con", exact: true });
  await expect(addChild).toBeVisible();
  // Canvas is zoom-scaled, so check the computed touch target, not pixels.
  const minH = await addChild.evaluate((el) => Number.parseFloat(getComputedStyle(el).minHeight));
  expect(minH).toBeGreaterThanOrEqual(44);
  await editor.fill("Cha mới");
  await addChild.click();
  // Draft saved on node 2, new child opened for editing.
  await expect(editor).toBeVisible();
  await expect(page.locator('[data-node-id="2"] .tx span').first()).toContainText("Cha mới");

  await editor.fill("Con mới");
  await page.getByRole("button", { name: "Thêm Chủ đề cùng cấp", exact: true }).click();
  await expect(editor).toBeVisible();
  // The child kept its text and a new sibling of it is now being edited.
  await expect(page.locator(".km-node").filter({ hasText: "Con mới" })).toHaveCount(1);
});
