import { expect, test } from "@playwright/test";

// ADR 0063 (amends 0050/0051): everyday content first; decoration in two named
// groups (Style / Media & links) collapsed by default, state remembered per
// device; hintLevel behind an (i) tap; Outline is its own collapsed section
// that closes when the Định nghĩa field gains focus.

test("rail groups: definition first, two named groups collapsed, outline collapsed by default", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => { localStorage.removeItem("kwanmind.railGroups"); localStorage.removeItem("kwanmind.railMore"); });
  await page.reload();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  const rail = page.locator(".km-rail");
  await expect(rail).toBeVisible();

  const styleToggle = page.getByTestId("rail-style-toggle");
  const mediaToggle = page.getByTestId("rail-media-toggle");
  await expect(styleToggle).toBeVisible();
  await expect(mediaToggle).toBeVisible();
  await expect(styleToggle).toContainText("Kiểu hiện");
  await expect(mediaToggle).toContainText("Ảnh & liên kết");
  await expect(styleToggle).not.toContainText("Mở rộng thêm:");
  await expect(styleToggle).toHaveAttribute("aria-expanded", "false");
  await expect(mediaToggle).toHaveAttribute("aria-expanded", "false");
  // ADR 0077: one-line descriptions visible while collapsed.
  await expect(page.getByTestId("rail-style-desc")).toContainText("Biểu tượng, hình dạng và màu cho Chủ đề đang chọn");
  await expect(page.getByTestId("rail-media-desc")).toContainText("Ảnh, file đính kèm và liên kết mở ngoài cho Chủ đề đang chọn");
  expect((await styleToggle.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(48);

  // Collapsed: decoration hidden; reassurance hint only shows when a group opens.
  await expect(rail.getByText("Hình dạng", { exact: true })).toBeHidden();
  await expect(rail).not.toContainText("Chỉ đổi cách hiện — không xoá Chủ đề.");
  const defBox = await rail.locator("textarea").first().boundingBox();
  const togBox = await styleToggle.boundingBox();
  expect(defBox && togBox && defBox.y < togBox.y).toBe(true);

  // hintLevel is not always visible: tap the (i) beside Mức to reveal it.
  await expect(rail).not.toContainText("Chi tiết tối đa đổi số Chủ đề hiện trên Bản đồ");
  const infoBtn = rail.getByRole("button", { name: /Chi tiết tối đa đổi số/ });
  await expect(infoBtn).toContainText("Giải thích");
  await expect(infoBtn).toHaveAttribute("aria-controls", "km-hint-level");
  expect((await infoBtn.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(48);
  await infoBtn.click();
  await expect(rail.locator("#km-hint-level")).toHaveAttribute("role", "note");
  await expect(rail).toContainText("Chi tiết tối đa đổi số Chủ đề hiện trên Bản đồ, không đổi nội dung Bản đồ.");

  // Outline: collapsed section with count; opens on tap, closes on Định nghĩa focus.
  const outlineToggle = page.getByTestId("rail-outline-toggle");
  await expect(outlineToggle).toContainText(/Dàn ý · \d+ chủ đề con/);
  await expect(outlineToggle).toHaveAttribute("aria-expanded", "false");
  await expect(rail.locator(".km-outline-item")).toBeHidden();
  await outlineToggle.click();
  await expect(rail.locator(".km-outline-item").first()).toBeVisible();
  await rail.locator("textarea").first().click();
  await expect(outlineToggle).toHaveAttribute("aria-expanded", "false");

  await styleToggle.click();
  await expect(styleToggle).toHaveAttribute("aria-expanded", "true");
  await expect(rail).toContainText("Chỉ đổi cách hiện — không xoá Chủ đề.");
  await expect(rail.getByText("Hình dạng", { exact: true })).toBeVisible();
  await expect(page.locator("#km-rail-style")).toBeVisible();

  // Remembered on this device across reload (new key kwanmind.railGroups).
  await page.reload();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  await expect(page.getByTestId("rail-style-toggle")).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#km-rail-style")).toBeAttached();
});

test("rail groups: existing decoration is summarised per group without auto-expanding", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("kwanmind.railGroups", JSON.stringify({ style: false, media: false })));
  await page.reload();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  await expect(page.locator(".km-rail")).toBeVisible();
  for (const testId of ["rail-style-toggle", "rail-media-toggle"]) {
    const toggle = page.getByTestId(testId);
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    const text = (await toggle.textContent()) ?? "";
    if (text.includes("Đã có:")) {
      expect(text).toMatch(/Biểu tượng|Hình dạng|Nhãn màu|Ảnh trong node|File đính kèm|Liên kết ngoài/);
    }
  }
});

// EU v5 flow 11: crumbs in the detail rail are jump buttons except the current topic.
test("rail crumbs: ancestor crumbs jump to that topic, current crumb is not a button", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  const rail = page.locator(".km-rail");
  await expect(rail).toBeVisible();
  await page.getByTestId("rail-outline-toggle").click();
  await rail.locator(".km-outline-item").nth(1).click();
  const crumbs = rail.locator(".km-railcrumbs");
  await expect(crumbs).toContainText("›");
  await expect(page.getByTestId("rail-crumb")).toHaveCount(1);
  await expect(crumbs.locator('[aria-current="true"]')).toBeVisible();
  await expect(page.getByTestId("due-note-non-task")).toBeVisible();
  await page.getByTestId("rail-crumb").first().click();
  await expect(page.getByTestId("rail-crumb")).toHaveCount(0);
  await expect(crumbs.locator('[aria-current="true"]')).toBeVisible();
  await expect(page.getByTestId("due-note-non-task")).toBeHidden();
});

// EU v6 flow 11: Dàn ý rows in the detail rail are real buttons — Tab-focusable,
// Enter selects the topic, touch target >=44px (via --control-min token).
test("rail outline rows: real buttons, keyboard Enter selects topic, >=44px tall", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  const rail = page.locator(".km-rail");
  await expect(rail).toBeVisible();
  await page.getByTestId("rail-outline-toggle").click();
  const rows = page.getByTestId("rail-outline-row");
  await expect(rows.first()).toBeVisible();
  expect(await rows.first().evaluate((el) => el.tagName)).toBe("BUTTON");
  expect((await rows.first().boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
  await rows.nth(1).focus();
  await expect(rows.nth(1)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("due-note-non-task")).toBeVisible();
});

// ADR 0063: a plain topic shows one line + switch; turning it on reveals the due group.
test("due note: plain topic shows switch line, turning on reveals the due group", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  const rail = page.locator(".km-rail");
  await expect(rail).toBeVisible();
  await expect(page.getByTestId("due-note-non-task")).toBeHidden(); // root: no note
  await page.getByTestId("rail-outline-toggle").click();
  await rail.locator(".km-outline-item").nth(1).click();
  await expect(page.getByTestId("due-note-non-task")).toBeVisible();
  await expect(page.getByTestId("due-note-non-task")).toContainText("Chuyển thành Việc để đặt hạn");
  const sw = page.getByTestId("due-note-non-task").getByRole("switch");
  await expect(sw).toHaveAttribute("aria-checked", "false");
  await expect(sw).toContainText("Tắt");
  await expect(sw.locator(".km-task-switch-track")).toBeVisible();
  await expect(sw.locator(".km-task-switch-knob")).toBeVisible();
  expect((await sw.locator(".km-task-switch-track").boundingBox())?.width ?? 0).toBeGreaterThan(40);
  expect((await sw.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(48);
  await sw.click();
  await expect(page.getByTestId("due-note-non-task")).toBeHidden();
  // ADR 0052 amend (#99): the date input folds behind "Chọn ngày khác…".
  await rail.getByRole("button", { name: /Chọn ngày khác/ }).click();
  await expect(rail.locator("#km-due")).toBeVisible();
});

test("rail groups: level below parent is labelled locked, definition stays above decoration", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  const rail = page.locator(".km-rail");
  await expect(rail).toBeVisible();
  await page.getByTestId("rail-outline-toggle").click();
  const items = rail.locator(".km-outline-item");
  const count = await items.count();
  let lockedSeen = false;
  for (let i = 0; i < count; i++) {
    await items.nth(i).click();
    const note = page.getByTestId("level-below-parent-note");
    if ((await note.count()) > 0 && (await note.first().isVisible().catch(() => false))) {
      await expect(note.first()).toContainText("Không nhỏ hơn Mức của Chủ đề cha");
      lockedSeen = true;
      break;
    }
  }
  expect(lockedSeen).toBe(true);
  const defBox = await rail.locator("textarea").first().boundingBox();
  const styleBox = await page.getByTestId("rail-style-toggle").boundingBox();
  expect(defBox && styleBox && defBox.y < styleBox.y).toBe(true);
});
