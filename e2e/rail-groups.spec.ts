import { expect, test } from "@playwright/test";

// ADR 0050/0051: everyday content first; decoration behind "Mở rộng thêm" listing what is inside when collapsed.
// Fresh device defaults collapsed; toggled state is remembered on this device.

test("rail groups: definition first, decoration collapsed by default, state remembered", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.removeItem("kwanmind.railMore"));
  await page.reload();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết" }).click();
  const rail = page.locator(".km-rail");
  await expect(rail).toBeVisible();

  const toggle = page.getByTestId("rail-more-toggle");
  await expect(toggle).toBeVisible();
  // Default selection is the root Chủ đề, which has no Biểu tượng (ADR 0051 §1).
  await expect(toggle).toContainText("Mở rộng thêm: Hình dạng, Nhãn màu, Ảnh trong node, File đính kèm, Liên kết ngoài");
  await expect(toggle).not.toContainText("Đã có:");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect((await toggle.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(48);

  // Collapsed: decoration hidden, reassurance visible, content above the toggle.
  await expect(rail.getByText("Hình dạng", { exact: true })).toBeHidden();
  await expect(rail).toContainText("Chỉ đổi cách hiện Chủ đề — không xoá Chủ đề. Trạng thái mở/đóng được nhớ trên máy này.");
  const defBox = await rail.locator("textarea").first().boundingBox();
  const togBox = await toggle.boundingBox();
  expect(defBox && togBox && defBox.y < togBox.y).toBe(true);

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(toggle).not.toContainText("Mở rộng thêm:");
  await expect(rail.getByText("Hình dạng", { exact: true })).toBeVisible();
  await expect(page.locator("#km-rail-more")).toBeVisible();

  // Remembered on this device across reload.
  await page.reload();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết" }).click();
  await expect(page.getByTestId("rail-more-toggle")).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#km-rail-more")).toBeAttached();
});

test("rail groups: existing decoration is summarised in the header without auto-expanding", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("kwanmind.railMore", "closed"));
  await page.reload();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết" }).click();
  await expect(page.locator(".km-rail")).toBeVisible();
  // Default starter map first topic may or may not carry decoration; if the
  // summary is present it must name an existing locked label and stay collapsed.
  const toggle = page.getByTestId("rail-more-toggle");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  const text = (await toggle.textContent()) ?? "";
  if (text.includes("Đã có:")) {
    expect(text).toMatch(/Biểu tượng|Hình dạng|Nhãn màu|Ảnh trong node|File đính kèm|Liên kết ngoài/);
  }
});

// ADR 0045 amend (PO phương án A): a plain topic shows one explanatory due note
// with a make-task action instead of hiding the due group entirely.
test("due note: plain topic explains hạn + make-task reveals the due group", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết" }).click();
  const rail = page.locator(".km-rail");
  await expect(rail).toBeVisible();
  await expect(page.getByTestId("due-note-non-task")).toBeHidden(); // root: no note
  await rail.locator(".km-outline-item").nth(1).click();
  await expect(page.getByTestId("due-note-non-task")).toBeVisible();
  await expect(page.getByTestId("due-note-non-task")).toContainText("Chủ đề này chưa phải Việc");
  await page.getByRole("button", { name: "Đánh dấu là Việc", exact: true }).click();
  await expect(page.getByTestId("due-note-non-task")).toBeHidden();
  // ADR 0052 amend (#99): the date input folds behind "Chọn ngày khác…".
  await rail.getByRole("button", { name: /Chọn ngày khác/ }).click();
  await expect(rail.locator("#km-due")).toBeVisible();
});
