import { expect, test } from "@playwright/test";

// L7/0097 guard for the future useHints extraction (highest-risk latent in
// mindmap-studio.tsx): the whole visible sequence, not isolated hints —
// welcome suppressed -> child hint -> acting on it (double-click empty
// canvas) learns it and opens the editor -> edit hint takes over -> finishing
// the edit learns that too -> switching to the outline surfaces the outline
// hint -> dismissing it persists across reload. Selectors/text mirror the
// existing contextual-hints + mindmap specs; no product code is touched.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("kwanmind.easyRead", "on")); // ADR 0145: spec needs the outline/detail controls
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
});

test("hint sequence: child -> edit (acted) -> outline (dismissed, persisted)", async ({ page }) => {
  await page.goto("/");
  // Fresh empty map: root only, so the child hint is the opening candidate.
  await page.getByRole("button", { name: "Thư viện" }).click();
  await page.getByRole("button", { name: "＋ Bản đồ mới" }).click();
  await page.keyboard.press("Escape"); // close any create-map dialog, as in mindmap.spec.ts
  const chip = page.locator(".km-smartchip");
  await expect(chip).toHaveCount(1);
  await expect(chip).toContainText("Nhấp đúp vùng trống để thêm Chủ đề con.");

  // Act on the hinted action instead of dismissing: double-click empty canvas
  // adds a child and opens its editor; child is learned, edit hint takes over.
  const stage = page.locator(".km-stage");
  const box = await stage.boundingBox();
  if (!box) throw new Error("stage missing");
  await page.mouse.dblclick(box.x + 36, box.y + 36);
  const editor = page.locator(".km-node .edit");
  await expect(editor).toBeVisible();
  await expect(chip).toHaveCount(1);
  await expect(chip).toContainText("Bấm Thêm để tạo tiếp, Xong để kết thúc");

  // Finish the edit: edit hint is learned and disappears with the editor.
  await editor.fill("Chủ đề từ chuỗi gợi ý");
  await editor.press("Control+Enter");
  await expect(editor).toHaveCount(0);
  await expect(chip).toHaveCount(0);
  await expect(page.locator('[data-node-id="2"]')).toContainText("Chủ đề từ chuỗi gợi ý");

  // Next step of the sequence: outline view surfaces its own hint.
  await page.getByRole("button", { name: "Dàn ý" }).click();
  await expect(chip).toHaveCount(1);
  await expect(chip).toContainText("Enter/F2: sửa");

  // Dismiss persists: learned hints stay off after reload + re-entering outline.
  await page.getByRole("button", { name: "Tắt gợi ý này" }).click();
  await expect(chip).toHaveCount(0);
  const stored = await page.evaluate(() => localStorage.getItem("kwanmind.hints.v1"));
  const parsed = JSON.parse(stored ?? "{}") as Record<string, { n: number; off: boolean }>;
  expect(parsed.child?.off).toBe(true);
  expect(parsed.edit?.off).toBe(true);
  expect(parsed.outline?.off).toBe(true);
  await page.reload();
  await page.getByRole("button", { name: "Dàn ý" }).click();
  await expect(page.locator(".km-smartchip")).toHaveCount(0);
});
