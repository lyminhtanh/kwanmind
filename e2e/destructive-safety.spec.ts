import { expect, test } from "@playwright/test";

// ADR 0073: destructive actions confirm; recoverable ones offer one-step Undo.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("kwanmind.easyRead", "on")); // ADR 0145: spec needs the outline/detail controls
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.easyRead", "on"); localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
});

async function makeEdit(page: import("@playwright/test").Page, text: string) {
  await page.goto("/");
  await page.locator('[data-node-id="2"]').dblclick();
  const editor = page.locator(".km-node .edit");
  await expect(editor).toBeVisible();
  await editor.fill(text);
  await editor.press("Control+Enter");
  await expect(page.locator(".km-stage")).toContainText(text);
}

async function openHistory(page: import("@playwright/test").Page) {
  await page.keyboard.press("Control+k");
  const palette = page.getByRole("dialog", { name: "Tìm lệnh" });
  await palette.getByRole("textbox", { name: "Tìm lệnh" }).fill("lịch sử thay đổi");
  await page.keyboard.press("Enter");
  const panel = page.getByRole("dialog", { name: "Lịch sử thay đổi" });
  await expect(panel).toBeVisible();
  return panel;
}

test("clear history requires confirm; cancelling leaves map and history intact (ADR 0073.1)", async ({ page }) => {
  await makeEdit(page, "Chủ đề đã sửa 0073");
  const panel = await openHistory(page);
  page.once("dialog", (d) => void d.dismiss());
  await panel.getByRole("button", { name: "Xóa toàn bộ lịch sử" }).click();
  await expect(panel).toBeVisible();
  await expect(panel.locator(".km-histrow").first()).toBeVisible();
  await expect(page.locator(".km-stage")).toContainText("Chủ đề đã sửa 0073");
});

test("jump to a past step with a future requires confirm, panel stays open, Redo returns (ADR 0073.2)", async ({ page }) => {
  await makeEdit(page, "Chủ đề nhảy mốc 0073");
  await page.getByRole("button", { name: "Hoàn tác" }).click();
  const panel = await openHistory(page);
  await expect(panel).toContainText("mốc mới hơn — sẽ mất khi sửa tiếp");
  await expect(panel).toContainText("Nhảy về một mốc cũ sẽ đưa bạn về đó.");
  page.once("dialog", (d) => void d.accept());
  // Oldest row = furthest past step.
  await panel.locator(".km-histrow").last().click({ force: true });
  await expect(panel).toBeVisible();
  await panel.getByRole("button", { name: "Đóng" }).click();
  await page.getByRole("button", { name: "Làm lại" }).click();
  await expect(page.locator(".km-stage")).toContainText("Chủ đề nhảy mốc 0073");
});

test("JSON import: cancel leaves map untouched; add-as-new creates a library entry (ADR 0073.3)", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Thêm" }).click();
  await page.getByRole("menuitem", { name: "File bản đồ" }).click();
  await page.getByRole("button", { name: /Dán JSON thủ công/ }).click();
  const box = page.locator("#km-io textarea");
  await page.locator("#km-io").getByRole("button", { name: "Xuất ra ô" }).first().click();
  const json = (await box.inputValue()).replace("Vietnam Through Its Three Regions", "Bản đồ nhập 0073");
  await box.fill(json);
  await page.locator("#km-io").getByRole("button", { name: "Nhập từ ô" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("thay bản đồ hiện tại");
  await dialog.getByRole("button", { name: "Hủy" }).click();
  await expect(page.locator(".km-mapname")).toContainText("Vietnam Through Its Three Regions");
  await page.locator("#km-io").getByRole("button", { name: "Nhập từ ô" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Thêm như bản đồ mới trong Thư viện" }).click();
  await expect(page.locator("#km-io")).toContainText("Đã thêm");
  const entries = await page.evaluate(() => {
    const raw = localStorage.getItem("kwanmind.maps.v2");
    return raw ? (JSON.parse(raw).entries as unknown[]).length : 0;
  });
  expect(entries).toBeGreaterThan(1);
});

test("JSON file import: confirms before commit, cancel leaves map intact, same file can be re-picked (EU v2-16)", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Thêm" }).click();
  await page.getByRole("menuitem", { name: "File bản đồ" }).click();
  await page.getByRole("button", { name: /Dán JSON thủ công/ }).click();
  const box = page.locator("#km-io textarea");
  await page.locator("#km-io").getByRole("button", { name: "Xuất ra ô" }).first().click();
  const json = (await box.inputValue()).split("Vietnam Through Its Three Regions").join("Bản đồ nhập từ file");
  const input = page.locator('#km-io input[type="file"][accept*=".json"]');
  const payload = { name: "map.json", mimeType: "application/json", buffer: Buffer.from(json) };
  await input.first().setInputFiles(payload);
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Lịch sử thay đổi");
  // File input must release the picked file so the same file can be chosen again.
  await expect.poll(async () => input.first().inputValue()).toBe("");
  await dialog.getByRole("button", { name: "Hủy" }).click();
  await expect(page.locator(".km-mapname")).toContainText("Vietnam Through Its Three Regions");
  // Re-pick the very same file: the confirm must appear again (not silently no-op).
  await input.first().setInputFiles(payload);
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.getByRole("alertdialog").getByRole("button", { name: "Thay bản đồ hiện tại" }).click();
  await expect(page.locator("#km-io")).toContainText("Hoàn tác");
  await page.locator("#km-io .km-iofoot").getByRole("button", { name: "Đóng" }).click();
  await expect(page.locator(".km-stage")).toContainText("Bản đồ nhập từ file");
  // One Undo restores the replaced map (it lives in Change history).
  await page.getByRole("button", { name: "Hoàn tác" }).click();
  await expect(page.locator(".km-stage")).toContainText("Vietnam Through Its Three Regions");
});

test("replace all at 1 occurrence confirms, Enter does nothing, one Undo restores (ADR 0073.4)", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await page.getByRole("button", { name: "Tìm và thay thế…" }).click();
  const panel = page.getByRole("dialog", { name: "Tìm và thay thế…" });
  await panel.getByRole("textbox", { name: "Tìm" }).fill("Coast");
  await panel.getByRole("textbox", { name: "Thay bằng" }).fill("Bờ biển");
  await panel.getByRole("textbox", { name: "Thay bằng" }).press("Enter");
  await expect(page.locator(".km-ol")).toContainText("The Central Coast");
  await panel.getByRole("button", { name: "Thay tất cả" }).click();
  await panel.getByRole("alertdialog").getByRole("button", { name: "Thay tất cả" }).click();
  await expect(panel).toContainText("Sai? Nhấn Hoàn tác (⌘Z).");
  await panel.getByRole("button", { name: /Hoàn tác/ }).click();
  await expect(page.locator(".km-ol")).toContainText("The Central Coast");
});

test("media remove: two-step confirm, Giữ lại focused, blob deleted only after Xóa hẳn (EU v3-11)", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  const rail = page.locator(".km-rail");
  await expect(rail).toBeVisible();
  await page.getByTestId("rail-media-toggle").click();
  await rail.locator("#km-node-attach-input").setInputFiles({ name: "x.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 minimal") });
  await expect(rail.getByRole("button", { name: /Gỡ file đính kèm: x\.pdf/ })).toBeVisible();
  await expect(page.locator('.km-attachbadge[aria-label="1 file đính kèm"]')).toBeVisible();
  await rail.getByRole("button", { name: /Gỡ file đính kèm: x\.pdf/ }).click();
  await expect(rail).toContainText("Gỡ file đính kèm “x.pdf”? File sẽ bị xóa hẳn khỏi máy này");
  await expect(rail.getByRole("button", { name: "Giữ lại" })).toBeFocused();
  await rail.getByRole("button", { name: "Giữ lại" }).click();
  await expect(rail.getByRole("button", { name: /Gỡ file đính kèm: x\.pdf/ })).toBeVisible();
  await rail.getByRole("button", { name: /Gỡ file đính kèm: x\.pdf/ }).click();
  await rail.getByRole("button", { name: "Xóa hẳn" }).click();
  await expect(rail.getByRole("button", { name: /Gỡ file đính kèm: x\.pdf/ })).toBeHidden();
});
