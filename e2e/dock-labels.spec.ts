import { expect, test } from "@playwright/test";

// PO feedback round 2 (ADR 0048): dock ⋯, Detail-level footnote/tooltips,
// and header cloud/lock state labels must be visible text in the default mode.

test("dock, detail note and header status labels are visible by default", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".km-dock")).toBeVisible();
  // ⋯ dock button carries its label on screen, not only in aria/title.
  await expect(page.locator(".km-dock button", { hasText: "Thu phóng" }).first()).toBeVisible();
  // Detail-level footnote under the segmented control.
  await expect(page.locator(".km-detailnote")).toContainText("Không xóa gì");
  await expect(page.locator(".km-detailnote")).toBeVisible();
  // Full tooltips per level.
  await expect(page.locator(".km-dock .km-seg button").first()).toHaveAttribute("title", /Chủ đề cấp 1/);
  await expect(page.locator(".km-dock .km-seg button").nth(1)).toHaveAttribute("title", /cấp 1 và 2/);
  await expect(page.locator(".km-dock .km-seg button").nth(2)).toHaveAttribute("title", /tất cả Chủ đề, mọi cấp/);
  // Header cloud state text (default: unlinked or saved-state wording).
  await expect(page.locator(".km-cloudbtn .km-easy-label")).toContainText(/Mây:|lên mây|Google/);
  await expect(page.locator(".km-cloudbtn .km-easy-label")).toBeVisible();
  await expect(page.locator(".km-lockbtn .km-easy-label")).toContainText(/Khóa sửa|Đang khóa/);
  await expect(page.locator(".km-lockbtn .km-easy-label")).toBeVisible();
});

test("narrow viewport: ⋯ label announces Zoom and Redo", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".km-dock button", { hasText: "Thu phóng và Làm lại" }).first()).toBeVisible();
});
