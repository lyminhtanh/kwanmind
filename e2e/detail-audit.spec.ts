import { expect, test } from "@playwright/test";

test("detail audit: history is a modal with trapped and restored focus", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="2"]').click();
  await page.keyboard.press("Control+k");
  await page.getByRole("textbox", { name: "Tìm lệnh" }).fill("lịch sử thay đổi");
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Lịch sử thay đổi" });
  await expect(dialog).toBeVisible();
  await expect(page.locator(".km-historywrap")).toHaveCSS("position", "fixed");
  await expect(page.locator(".km-historywrap .km-helpscrim")).toBeVisible();
  await expect(page.locator(".km-dockw")).toBeHidden();
  await expect(dialog.getByRole("button", { name: "Đóng", exact: true })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  await page.keyboard.press("Tab");
  expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('[data-node-id="2"]')).toBeFocused();
});

test("detail audit: palette shortcuts have contrast, platform notation and a useful empty state", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="5"]').click();
  await page.keyboard.press("Control+k");
  const palette = page.getByRole("dialog", { name: "Tìm lệnh" });
  const selectedKey = palette.locator(".km-paletteitem.on kbd").first();
  await expect(selectedKey).toBeVisible();
  const contrast = await selectedKey.evaluate((el) => {
    const rgb = (value: string) => (value.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
    const luminance = (value: number[]) => {
      const channels = value.map((channel) => {
        const normalized = channel / 255;
        return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
      });
      return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
    };
    const style = getComputedStyle(el);
    const foreground = luminance(rgb(style.color));
    const background = luminance(rgb(style.backgroundColor));
    return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
  });
  expect(contrast).toBeGreaterThanOrEqual(4.5);
  const input = palette.getByRole("textbox", { name: "Tìm lệnh" });
  await input.fill("liên kết chéo");
  const crosslink = palette.locator(".km-paletteitem").first();
  await expect(crosslink).toContainText(process.platform === "darwin" ? "⌘" : "Ctrl");
  await expect(crosslink).not.toContainText(process.platform === "darwin" ? "Ctrl" : "⌘");
  await input.fill("không-có-lệnh-này");
  await expect(palette.getByRole("button", { name: "Xóa tìm kiếm" })).toBeVisible();
  await expect(palette).toContainText("Esc để đóng");
  await palette.getByRole("button", { name: "Xóa tìm kiếm" }).click();
  await expect(input).toHaveValue("");
  await expect(palette.locator(".km-paletteitem").first()).toBeVisible();
});

test("detail audit: context menu is grouped and exposes shared shortcuts", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="5"]').click({ button: "right" });
  const menu = page.locator("[data-ctxmenu] .km-menucol");
  await expect(menu).toBeVisible();
  for (const name of ["Chỉnh sửa", "Hiển thị", "Trình bày", "Hành động nguy hiểm"]) {
    await expect(menu.getByRole("group", { name, exact: true })).toBeVisible();
  }
  await expect(menu.getByRole("menuitem", { name: /Sửa chữ/ })).toContainText("F2");
  await expect(menu.locator(".km-danger")).toContainText("Del");
  await expect(menu.getByRole("menuitem", { name: /Chủ đề con/ })).toContainText("Tab");
});

test("detail audit: presentation metadata stays readable and notes have a reserved panel", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Trình bày", exact: true }).click();
  const meta = page.locator(".km-present-meta");
  await expect(meta).toBeVisible();
  expect(await meta.evaluate((el) => [...el.querySelectorAll<HTMLElement>(":scope > span")].every((span) => span.scrollWidth <= span.clientWidth + 1 && getComputedStyle(span).textOverflow !== "ellipsis"))).toBe(true);
  await page.locator(".km-present-bar").getByRole("button", { name: /Ghi chú/ }).click();
  const notes = page.locator(".km-present-notes");
  await expect(notes).toBeVisible();
  await expect(notes.getByRole("heading", { name: "Ghi chú" })).toBeVisible();
  const notesBox = await notes.boundingBox();
  const stagePadding = await page.locator(".km-stage").evaluate((el) => parseFloat(getComputedStyle(el).paddingRight));
  expect(notesBox).toBeTruthy();
  expect(stagePadding).toBeGreaterThanOrEqual(notesBox!.width);
  await notes.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(notes).toHaveCount(0);
});

test("detail audit: focus mode hides minimap and collapses dock until requested", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="2"]').click();
  await page.keyboard.press("Control+k");
  await page.getByRole("textbox", { name: "Tìm lệnh" }).fill("chế độ tập trung");
  await page.keyboard.press("Enter");
  await expect(page.locator(".km-main")).toHaveClass(/focus-mode/);
  await expect(page.locator("[data-km-minimap]")).toHaveCount(0);
  await expect(page.locator(".km-dock-expand")).toBeVisible();
  await page.locator(".km-dock-expand").click();
  await expect(page.locator(".km-dock-collapse")).toBeVisible();
  await expect(page.locator("[data-km-minimap]")).toHaveCount(0);
});

test("detail audit: guide topics filter and inspector has header scroll clearance", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Trợ lý vẽ bản đồ" }).click();
  const dialog = page.getByRole("dialog", { name: "Trợ lý vẽ bản đồ" });
  const filter = dialog.getByRole("searchbox", { name: "Lọc chủ đề hướng dẫn" });
  await filter.fill("lịch sử thay đổi");
  const matches = dialog.locator(".km-guidetopics details");
  await expect(matches).toHaveCount(1);
  await expect(matches.first()).toHaveAttribute("open", "");
  await expect(matches.first()).toContainText("Lịch sử thay đổi và Hoàn tác");
  await dialog.getByRole("button", { name: "Xóa lọc" }).click();
  await expect(dialog.locator(".km-guidetopics details").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator("header").getByRole("button", { name: "Ngăn chi tiết", exact: true }).click();
  const rail = page.locator(".km-rail");
  await expect(rail).toBeVisible();
  const box = await rail.boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(360);
  const clearance = await rail.evaluate((el) => parseFloat(getComputedStyle(el).scrollPaddingTop));
  const headerHeight = (await page.locator(".km-railhead").boundingBox())!.height;
  expect(clearance).toBeGreaterThanOrEqual(headerHeight);
});
