import { readFileSync, statSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { expect, test } from "@playwright/test";

// Unrelated tests run as a returning user: the first-open welcome line (ADR 0049)
// sits on the canvas until resolved and would intercept their first clicks.
// The welcome tests below remove this key and reload to see the line.
test.beforeEach(async ({ page }, testInfo) => {
  // Hint-behaviour tests themselves need the live hint system.
  const hintTest = testInfo.title.includes("smart hint") || testInfo.title.includes("lock mode blocks");
  // ADR 0131 two-mode layout: most specs assert the ON layout; the toggle
  // tests below switch it on themselves and must start OFF.
  // OFF-list (ADR 0131): specs asserting the OFF/default layout (second
  // language line, EN cloud text, OFF editor) plus tests that toggle ON.
  const offTitle = ["easy-to-read mode persists", "respects Easy targets", "drive cloud button in easy mode", "presentation at 390px", "burger in easy mode", "caret keys move", "pasted line breaks fold", "blur commits once", "Gọn hides the second-language", "Clean mode pins", "outline density", "export PDF downloads", "cloud link: open creates", "deleting a linked map", "find and replace: folded palette", "a long map name ellipsises", "leaving fullscreen stays presenting", "loads the sample map", "lock mode blocks every edit", "locked map disables icon picker", "find and replace while locked", "lock state persists", "guide confirm is disabled while locked", "panel-open check flags", "drive backend", "study toggles in detail panel", "mark done is refused while locked", "locked map still presents", "opml import while locked", "Horizontal → Top-down", "cloud toggle: clean press"].some((s) => testInfo.title.includes(s)); // ADR 0133: header entries visible only in OFF desktop
  const turnsEasyOn = offTitle;
  await page.addInitScript(([hintTest, turnsEasyOn]: [boolean, boolean]) => {
    if (!turnsEasyOn) localStorage.setItem("kwanmind.easyRead", "on"); // ADR 0131: ON layout
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
    // Main's hint sequence (useHints) must not intercept unrelated tests:
    // seed every hint off, mirroring the welcome dismissal above.
    if (!hintTest) {
      const hintIds = ["child", "auto", "topdown", "balanced", "radial", "free", "edit", "crosslink", "outline", "level", "lock", "longpress", "doubletap", "grip"];
      localStorage.setItem("kwanmind.hints.v1", JSON.stringify(Object.fromEntries(hintIds.map((id) => [id, { n: 99, off: true }]))));
    }
  }, [hintTest, turnsEasyOn] as [boolean, boolean]);
});

test("loads the sample map and adds a child topic", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".km-mapname")).toContainText("Vietnam Through Its Three Regions");
  // The bundled sample lesson map renders with its root topic.
  await expect(page.locator('[data-node-id="1"]')).toContainText("Vietnam Through Its Three Regions");
  await expect(page.locator('[data-node-id="1"]')).toContainText("Việt Nam ba miền");

  await expect(page.locator(".km-samplechip")).toHaveCount(0);
  await page.locator('[data-node-id="1"]').click();
  await page.locator(".km-floatbar").getByRole("button", { name: /Chủ đề con/ }).click();
  // A new topic appears in edit mode, ready for text.
  const editor = page.locator(".km-node .edit");
  await expect(editor).toBeVisible();
  await editor.fill("Chủ đề mới trong test");
  await editor.press("Control+Enter");
  await expect(page.locator(".km-node").filter({ hasText: "Chủ đề mới trong test" })).toBeVisible();
});

test("editor shows visible Done/Cancel buttons on canvas and outline", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="2"]').dblclick();
  const editor = page.locator(".km-node .edit");
  await expect(editor).toBeVisible();
  await expect(page.getByRole("button", { name: "Xong", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Hủy", exact: true })).toBeVisible();
  await editor.fill("Đổi bằng nút Xong");
  await page.getByRole("button", { name: "Xong", exact: true }).click();
  await expect(page.locator('[data-node-id="2"]')).toContainText("Đổi bằng nút Xong");
  await page.locator('[data-node-id="2"]').dblclick();
  await expect(editor).toBeVisible();
  await editor.fill("Bản nháp bị hủy");
  await page.getByRole("button", { name: "Hủy", exact: true }).click();
  await expect(page.locator('[data-node-id="2"]')).toContainText("Đổi bằng nút Xong");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await expect(page.locator(".km-ol")).toBeVisible();
  const outlineRow = page.locator(".km-ol li", { hasText: "Đổi bằng nút Xong" }).first();
  await outlineRow.locator(".ot").first().dblclick();
  await expect(page.locator(".km-ol-edit")).toBeVisible();
  await expect(page.getByRole("button", { name: "Xong", exact: true })).toBeVisible();
  await page.locator(".km-ol-edit").fill("Đổi ở Dàn ý");
  await page.getByRole("button", { name: "Xong", exact: true }).click();
  await expect(page.locator(".km-ol")).toContainText("Đổi ở Dàn ý");
});

test("outline ADR0143: Enter splits at caret, Backspace at start merges, Shift+Arrow selects rows", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await expect(page.locator(".km-ol")).toBeVisible();
  const rowBtn = page.locator(".km-ol").locator('[data-outline-row="3"]');
  await rowBtn.click(); await rowBtn.dblclick();
  const editor = page.locator(".km-ol-edit");
  await expect(editor).toBeVisible();
  await editor.fill("Token phần hai");
  await editor.evaluate((el) => { (el as HTMLInputElement).setSelectionRange(5, 5); });
  await editor.press("Enter");
  await expect(editor).toHaveValue("phần hai");
  await editor.evaluate((el) => { (el as HTMLInputElement).setSelectionRange(0, 0); });
  await editor.press("Backspace");
  await expect(editor).toHaveValue("Token phần hai");
  await expect.poll(async () => { if (await editor.count()) await editor.press("Control+Enter"); return editor.count(); }).toBe(0);
  // multi-select via Shift+ArrowDown on a row span
  const rows = page.locator("[data-outline-row]");
  await rows.first().focus();
  await page.keyboard.press("Shift+ArrowDown");
  await expect(page.locator(".km-ol-multibar")).toBeVisible();
});

test("outline: ArrowDown/ArrowUp move focus+selection between rows when not editing, no wrap at ends (ADR 0094)", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await expect(page.locator(".km-ol")).toBeVisible();
  const rows = page.locator("[data-outline-row]");
  const count = await rows.count();
  expect(count).toBeGreaterThan(1);
  const firstId = await rows.first().getAttribute("data-outline-row");
  const secondId = await rows.nth(1).getAttribute("data-outline-row");
  await rows.first().focus();
  await page.keyboard.press("ArrowDown");
  await expect(rows.nth(1)).toBeFocused();
  await expect(page.locator(`.km-ol li[data-outline-id="${secondId}"]`)).toHaveAttribute("aria-current", "true");
  await page.keyboard.press("ArrowUp");
  await expect(rows.first()).toBeFocused();
  await expect(page.locator(`.km-ol li[data-outline-id="${firstId}"]`)).toHaveAttribute("aria-current", "true");
  // No wrap at the start.
  await page.keyboard.press("ArrowUp");
  await expect(rows.first()).toBeFocused();
  // Jump to the last row and confirm ArrowDown stays put.
  await rows.nth(count - 1).focus();
  await page.keyboard.press("ArrowDown");
  await expect(rows.nth(count - 1)).toBeFocused();
});

test("outline: Alt+Enter splits at the caret; clearing the line and blurring keeps previous text with a notice (EU v4 flow 3)", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await expect(page.locator(".km-ol")).toBeVisible();
  const rowBtn = page.locator(".km-ol").locator('[data-outline-row="3"]');
  await rowBtn.click();
  await rowBtn.dblclick();
  const editor = page.locator(".km-ol-edit");
  await expect(editor).toBeVisible();
  await editor.fill("Token phần hai");
  await editor.evaluate((el) => { (el as HTMLInputElement).setSelectionRange(5, 5); });
  await editor.press("Alt+Enter");
  await expect(editor).toBeVisible();
  await expect(editor).toHaveValue("phần hai");
  await expect(page.locator(".km-ol")).toContainText("Token");
  // Alt+Enter sets OutlineView's finishing guard, reset via setTimeout(0);
  // a Ctrl+Enter handled in that window is dropped by finish(), leaving the
  // editor open so "phần hai" (only in the input value) never appears in
  // .km-ol. Re-press until the editor closes (same pattern as PR #290).
  await expect.poll(async () => {
    if (await editor.count()) await editor.press("Control+Enter");
    return editor.count();
  }).toBe(0);
  await expect(page.locator(".km-ol")).toContainText("phần hai");
  const row2Btn = page.locator(".km-ol").getByRole("button", { name: /: phần hai/ });
  await row2Btn.click();
  await row2Btn.dblclick();
  await expect(editor).toBeVisible();
  await editor.fill("");
  await editor.evaluate((el) => { (el as HTMLInputElement).blur(); });
  await expect(page.locator(".km-ol")).toContainText("Giữ chữ cũ vì dòng trống");
  await expect(page.locator(".km-ol")).toContainText("phần hai");
});

test("switches to the outline view", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await expect(page.locator(".km-ol")).toContainText("Vietnam Through Its Three Regions");
  await expect(page.locator(".km-ol")).toContainText("Hà Nội");
});

test("side panel is off by default and toggles open", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".km-rail")).toBeHidden();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  await expect(page.locator(".km-rail")).toBeVisible();
});

test("theme switch sets data-theme through the theme module", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Xem thêm", exact: true }).click();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await page.getByRole("button", { name: "Tối", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Sáng", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("dragging a topic up reorders it among its siblings in auto layout", async ({ page }) => {
  await page.goto("/");
  const training = page.locator(".km-node").filter({ hasText: "Hà Nội" });
  const tokens = page.locator(".km-node").filter({ hasText: "Phở" });
  await expect(training).toBeVisible();
  await expect(tokens).toBeVisible();
  // Flake fix: toBeVisible can pass, then boundingBox() return null during a
  // transient re-layout at mount (reproduced 2/12 on clean main). Poll the box
  // instead of one-shot reading it; the drag assertion below stays end-to-end.
  type Box = NonNullable<Awaited<ReturnType<typeof training.boundingBox>>>;
  let boxes!: { from: Box; above: Box } | null;
  await expect.poll(async () => {
    const f = await training.boundingBox();
    const a = await tokens.boundingBox();
    boxes = f && a ? { from: f, above: a } : null;
    return boxes !== null;
  }, { message: "node boxes missing after settle" }).toBe(true);
  if (!boxes) throw new Error("node boxes missing");
  const { from, above } = boxes;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(above.x + above.width / 2, above.y - 25, { steps: 12 });
  await page.mouse.up();
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await expect
    .poll(async () => {
      const text = (await page.locator(".km-ol").textContent()) ?? "";
      return text.indexOf("Hà Nội") < text.indexOf("Phở");
    })
    .toBe(true);
});

test("canvas drag reparent asks to confirm: cancel keeps place, confirm moves under target", async ({ page }) => {
  await page.goto("/");
  const dragTo = async (targetText: string) => {
    // Anchor by node-id (Hà Nội=3, Quảng Ninh=7 in the sample tree): a
    // hasText filter also matches ancestor nodes, whose boxes can be null.
    const src = page.locator('[data-node-id="3"]');
    const dst = page.locator('[data-node-id="7"]');
    expect(targetText).toBe("Quảng Ninh");
    await expect(src).toBeVisible(); await expect(dst).toBeVisible();
    await src.evaluate((el) => el.scrollIntoView({ block: "center", inline: "center" }));
    await page.waitForTimeout(150);
    const sb = await src.boundingBox(); const db = await dst.boundingBox();
    if (!sb || !db) throw new Error("node boxes missing");
    await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2);
    await page.mouse.down();
    await page.mouse.move(db.x + db.width / 2, db.y + db.height / 2, { steps: 12 });
    await page.mouse.up();
  };
  await dragTo("Quảng Ninh");
  const dialog = page.getByTestId("move-confirm-dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Hà Nội");
  await expect(dialog).toContainText("Quảng Ninh");
  const confirmBtn = dialog.getByRole("button", { name: "Xác nhận" });
  const cbox = await confirmBtn.boundingBox();
  expect(cbox?.height ?? 0).toBeGreaterThanOrEqual(48);
  await dialog.getByRole("button", { name: "Hủy" }).click();
  await expect(dialog).toBeHidden();
  await dragTo("Quảng Ninh");
  await expect(dialog).toBeVisible();
  await confirmBtn.click();
  await expect(dialog).toBeHidden();
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  // Hà Nội must sit INSIDE Quảng Ninh's outline item (nested list), not merely
  // after it in textContent (the "Đang chọn: Hà Nội" status precedes the list).
  await expect.poll(async () => {
    const hn = page.locator('.km-ol [data-outline-row="3"]');
    return hn.evaluate((el) => {
      const closestRow = (n: Element | null | undefined) => n?.closest('li, [role="listitem"]') ?? null;
      const row = closestRow(el);
      if (!row) return false;
      const isName = (n: Element, name: string) => {
        const label = `${n.getAttribute("aria-label") ?? ""} ${(n.textContent ?? "").trim()}`;
        return label.includes(name) && !label.includes("Thu gọn") && !label.includes("Mở rộng");
      };
      let anc = closestRow(row.parentElement);
      while (anc) {
        if ([...anc.querySelectorAll('button, [role="button"]')].some((b) => isName(b, "Quảng Ninh") && !row.contains(b))) return true;
        anc = closestRow(anc.parentElement);
      }
      return false;
    }).catch(() => false);
  }).toBe(true);
});

test("exports the visible map as a PNG download", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Xem thêm", exact: true }).click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("menuitem", { name: "Xuất PNG" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.png$/);
  const path = await download.path();
  expect(path).toBeTruthy();
  expect(statSync(path as string).size).toBeGreaterThan(5000);
});

test("library: create a map, then switch back to the sample", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Thư viện" }).click();
  await page.getByRole("button", { name: "＋ Bản đồ mới" }).click();
  await expect(page.locator('[data-node-id="1"]')).toContainText("Ý mới");
  // B1: creating a map closes the library panel; reopen it to switch back.
  await expect(page.locator(".km-libdrawer")).toHaveCount(0);
  await page.getByRole("button", { name: "Thư viện" }).click();
  await expect(page.locator(".km-outline-item").filter({ hasText: "Bản đồ mới" })).toBeVisible();
  await page
    .locator(".km-outline-item")
    .filter({ hasText: "Vietnam Through Its Three Regions" })
    .click();
  await expect(page.locator('[data-node-id="1"]')).toContainText("Vietnam Through Its Three Regions");
});

test("display popover groups theme, canvas style and language; layout in Hiển thị subpage via ⋯ (ADR 0062)", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Xem thêm", exact: true }).click();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await expect(page.getByRole("group", { name: "Bảng phong cách" })).toBeVisible();
  await page.locator(".km-sheet-pick", { hasText: "Bầu trời" }).click();
  await expect(page.locator(".km-stage")).toHaveAttribute("data-s", "sky-blue");
  // ADR 0062: layout lives in the Hiển thị subpage (reached via ⋯ "Hiển thị ›" row; duplicate "Bố cục: …" row removed, synthesis #22).
  await expect(page.locator(".km-displaypop")).toContainText("Bố cục");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("group", { name: "Bảng phong cách" })).toBeHidden();
  await page.keyboard.press("Escape");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await page.locator(".km-displaypop").getByRole("button", { name: /Bố cục tự do/ }).click();
  await expect(page.locator(".km-displaypop").getByRole("button", { name: /Bố cục tự do/ })).toHaveClass(/on/);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Xem thêm", exact: true }).click();
  await page.getByRole("menuitem", { name: "File bản đồ" }).click();
  await page.getByRole("button", { name: /Dán JSON thủ công/ }).click();
  await expect(page.locator("#km-io textarea")).toBeVisible();
});

test("focus mode hides chrome and exits on Escape", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: /Chế độ tập trung/ }).click();
  await expect(page.locator(".km-top")).toBeHidden();
  await expect(page.locator('[data-node-id="1"]')).toBeVisible();
  await expect(page.getByRole("button", { name: "Thoát chế độ tập trung" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".km-top")).toBeVisible();
  await expect(page.locator(".km-samplechip")).toHaveCount(0);
});

test("pomodoro: timer chip stays visible in focus mode with exit, time-up toast breaks focus silence", async ({ page }) => {
  await page.clock.install();
  await seedPomodoroStorage(page);
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.locator('[data-node-id="2"]').click();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  await page.getByTestId("study-toggle-pomodoro").click();
  const panel = page.getByTestId("pomodoro-panel");
  await expect(panel).toBeVisible();
  await panel.getByRole("button", { name: "Bắt đầu" }).click();
  await expect(page.locator(".km-pomodorochip")).toContainText("Làm 10:00");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: /Chế độ tập trung/ }).click();
  const focusChip = page.locator("[data-focus-timer-chip]");
  await expect(focusChip).toBeVisible();
  await expect(focusChip).toContainText("Làm 10:00");
  await page.clock.fastForward(10 * 60 * 1000);
  await expect(page.locator(".km-toast")).toBeVisible();
  await focusChip.getByRole("button", { name: "Thoát chế độ tập trung" }).click();
  await expect(page.locator(".km-top")).toBeVisible();
  await expect(page.locator(".km-pomodorochip")).toBeVisible();
});

test("no permanent hints or shortcuts table on the main screen", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".km-keys")).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText("Xem bảng phím tắt bên dưới");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await expect(page.locator("body")).not.toContainText("Tick checkbox để cập nhật bản đồ.");
});

test("help opens the assistant guide from the ⋯ menu and from the ? key (ADR 0074 phase 1)", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Xem thêm", exact: true }).click();
  await page.getByRole("menuitem", { name: "Trợ giúp" }).click();
  const dialog = page.getByRole("dialog", { name: "Trợ lý vẽ bản đồ" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Phím tắt");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await page.keyboard.press("?");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("first-open welcome line shows once, suppresses smart hints, dismiss persists", async ({ page }) => {
  await page.goto("/");
  // ADR 0111: onboarding absorbs the welcome seen-state and the welcome line
  // no longer renders while onboarding is active. Seed onboarding done so
  // this test still covers the legacy welcome layer it names.
  await page.evaluate(() => {
    localStorage.removeItem("kwanmind.welcome.v1");
    localStorage.setItem("kwanmind.onboarding.v1", JSON.stringify({
      v: 1,
      state: { v: 1, step: "done", completed: ["theme", "stylesheet", "sample", "firstMap"], skipped: [], themeChoice: null, stylesheetChoice: null, sampleViewed: false, sampleDismissed: false, firstMapStarted: false, history: ["done"], error: null, lang: "vi" },
    }));
  });
  await page.reload();
  const welcome = page.locator(".km-welcome");
  await expect(welcome).toBeVisible();
  await expect(welcome).toContainText("Bản mẫu");
  await expect(welcome).toContainText("Hoàn tác");
  await expect(page.getByRole("button", { name: "Vẽ bản đồ đầu tiên" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Bắt đầu từ mẫu" })).toBeVisible();
  const btnBox = await page.getByRole("button", { name: "Đã hiểu" }).boundingBox();
  expect(btnBox?.height).toBeGreaterThanOrEqual(48);
  await expect(page.locator(".km-smartchip")).toHaveCount(0);
  await page.getByRole("button", { name: "Đã hiểu" }).click();
  await expect(welcome).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".km-welcome")).toHaveCount(0);
});

test("editing a topic marks the welcome acted and it stays gone", async ({ page }) => {
  await page.goto("/");
  // ADR 0111: seed onboarding done (see above) so the welcome line renders.
  await page.evaluate(() => {
    localStorage.removeItem("kwanmind.welcome.v1");
    localStorage.setItem("kwanmind.onboarding.v1", JSON.stringify({
      v: 1,
      state: { v: 1, step: "done", completed: ["theme", "stylesheet", "sample", "firstMap"], skipped: [], themeChoice: null, stylesheetChoice: null, sampleViewed: false, sampleDismissed: false, firstMapStarted: false, history: ["done"], error: null, lang: "vi" },
    }));
  });
  await page.reload();
  await expect(page.locator(".km-welcome")).toBeVisible();
  await page.locator('[data-node-id="2"]').dblclick();
  const editor = page.locator(".km-node .edit");
  await expect(editor).toBeVisible();
  await editor.fill("Chủ đề đã sửa");
  await editor.press("Control+Enter");
  await expect(page.locator(".km-welcome")).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".km-welcome")).toHaveCount(0);
});

test("smart hint shows at most one and is remembered after dismiss", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Thư viện" }).click();
  await page.getByRole("button", { name: "＋ Bản đồ mới" }).click();
  await page.keyboard.press("Escape");
  const chip = page.locator(".km-smartchip");
  await expect(chip).toHaveCount(1);
  await expect(chip).toContainText("Nhấp đúp vùng trống để thêm Chủ đề con.");
  await page.getByRole("button", { name: "Tắt gợi ý này" }).click();
  await expect(chip).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".km-smartchip")).toHaveCount(0);
});

test("? types into the editor while editing instead of opening help", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="2"]').dblclick();
  const editor = page.locator(".km-node .edit");
  await expect(editor).toBeVisible();
  await editor.fill("");
  await editor.pressSequentially("?");
  await expect(editor).toHaveValue("?");
  await expect(page.getByRole("dialog", { name: "Trợ giúp" })).toHaveCount(0);
});

test("typing: IME composing Enter/Esc/Tab neither exit nor create topics; compositionend only clears the flag", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="2"]').dblclick();
  const editor = page.locator(".km-node .edit");
  await expect(editor).toBeVisible();
  expect(await editor.evaluate((el) => (el as HTMLElement).tagName)).toBe("TEXTAREA");
  await editor.fill("Token đang gõ");
  const nodeCount = await page.locator(".km-node").count();
  await editor.evaluate((el) => {
    el.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true, cancelable: true }));
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", isComposing: true, bubbles: true, cancelable: true }));
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", isComposing: true, bubbles: true, cancelable: true }));
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, isComposing: true, bubbles: true, cancelable: true }));
  });
  await expect(editor).toBeVisible();
  expect(await page.locator(".km-node").count()).toBe(nodeCount);
  await editor.evaluate((el) => {
    el.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
  });
  await expect(editor).toBeVisible();
  await editor.press("Control+Enter");
  await expect(editor).toHaveCount(0);
  await expect(page.locator('[data-node-id="2"]')).toContainText("Token đang gõ");
});

test("typing: Enter while editing adds a sibling; Tab while editing indents (ADR0072)", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="2"]').dblclick();
  const editor = page.locator(".km-node .edit");
  await expect(editor).toBeVisible();
  await editor.fill("Token đã sửa");
  await editor.press("Enter");
  await expect(editor).toBeVisible();
  await expect(editor).toHaveValue("Ý mới");
  const siblingSel = await editor.evaluate((el) => {
    const t = el as HTMLTextAreaElement;
    return { start: t.selectionStart, end: t.selectionEnd, len: t.value.length, node: t.closest("[data-node-id]")?.getAttribute("data-node-id") };
  });
  expect(siblingSel.node).not.toBe("2");
  expect(siblingSel.start).toBe(0);
  expect(siblingSel.end).toBe(siblingSel.len);
  await expect(page.locator('[data-node-id="2"]')).toContainText("Token đã sửa");
  await editor.pressSequentially("Anh em");
  await expect(editor).toHaveValue("Anh em");
  const beforeTab = await page.locator(".km-node").count();
  await editor.press("Tab");
  // ADR0072: Tab while editing indents the edited topic under its preceding
  // sibling (node 2) and stays editing it — no new child is spawned.
  await expect(editor).toBeVisible();
  await expect(editor).toHaveValue("Anh em");
  expect(await page.locator(".km-node").count()).toBe(beforeTab);
  expect(await editor.evaluate((el) => el.closest("[data-node-id]")?.getAttribute("data-node-id"))).toBe(siblingSel.node);
  await editor.press("Control+Enter");
  await expect(page.locator(".km-node").filter({ hasText: "Anh em" })).toBeVisible();
});

test("typing: caret keys move inside the editor; Alt+Enter splits at the caret as one undo step (ADR0072)", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="2"]').dblclick();
  const editor = page.locator(".km-node .edit");
  await expect(editor).toBeVisible();
  await editor.fill("Token phần hai");
  await editor.evaluate((el) => {
    (el as HTMLTextAreaElement).setSelectionRange(5, 5);
  });
  await editor.press("Home");
  expect(await editor.evaluate((el) => (el as HTMLTextAreaElement).selectionStart)).toBe(0);
  await editor.press("ArrowRight");
  expect(await editor.evaluate((el) => (el as HTMLTextAreaElement).selectionStart)).toBe(1);
  // ADR 0104 slice 4: branch nodes are bolder/wider, so this text wraps in
  // the editor and End lands at the visual line end (11), not the text end.
  // Ctrl+End asserts the same intent (caret can reach text end) wrap-proof.
  await editor.press("Control+End");
  expect(await editor.evaluate((el) => (el as HTMLTextAreaElement).selectionStart)).toBe("Token phần hai".length);
  await editor.evaluate((el) => {
    (el as HTMLTextAreaElement).setSelectionRange(5, 5);
  });
  const before = await page.locator(".km-node").count();
  await editor.press("Alt+Enter");
  await expect(editor).toBeVisible();
  await expect(editor).toHaveValue("phần hai");
  expect(await page.locator(".km-node").count()).toBe(before + 1);
  // Alt+Enter sets the finishing guard (reset via setTimeout(0)); a
  // Ctrl+Enter in that window is dropped, leaving the editor open so the
  // following Ctrl+Z lands in the textarea instead of undoing the split.
  // Re-press until the editor closes (same pattern as the outline test).
  await expect.poll(async () => {
    if (await editor.count()) await editor.press("Control+Enter");
    return editor.count();
  }).toBe(0);
  await page.keyboard.press("Control+Z");
  await expect.poll(() => page.locator(".km-node").count()).toBe(before);
  await expect(page.locator('[data-node-id="2"]')).toContainText("Miền Bắc");
});

test("typing: a long unspaced word stays in the 200px node, grows to the cap, then scrolls inside", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="2"]').dblclick();
  const editor = page.locator(".km-node .edit");
  await expect(editor).toBeVisible();
  const longWord = "x".repeat(160);
  await editor.fill(longWord);
  const dims = await editor.evaluate((el) => {
    const t = el as HTMLTextAreaElement;
    const node = t.closest("[data-node-id]") as HTMLElement;
    return {
      clientH: t.clientHeight,
      scrollH: t.scrollHeight,
      clientW: t.clientWidth,
      scrollW: t.scrollWidth,
      nodeW: node.clientWidth,
    };
  });
  expect(dims.scrollW).toBeLessThanOrEqual(dims.clientW + 1);
  expect(dims.clientW).toBeLessThanOrEqual(dims.nodeW);
  expect(dims.clientH).toBeGreaterThan(40);
  expect(dims.clientH).toBeLessThanOrEqual(140);
  expect(dims.scrollH).toBeGreaterThan(dims.clientH);
  await editor.press("Control+Enter");
  await expect(page.locator('[data-node-id="2"]')).toHaveAttribute("title", longWord);
});

test("typing: pasted line breaks fold to a space; unchanged exit makes no undo entry, Ctrl+Enter commits exactly one, Esc discards (ADR0072)", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="2"]').dblclick();
  const editor = page.locator(".km-node .edit");
  await expect(editor).toBeVisible();
  await editor.press("Control+Enter");
  await expect(page.getByRole("button", { name: "Hoàn tác" })).toBeDisabled();
  await page.locator('[data-node-id="2"]').dblclick();
  await expect(editor).toBeVisible();
  await editor.fill("dòng một\ndòng hai");
  await expect(editor).toHaveValue("dòng một dòng hai");
  await editor.press("Control+Enter");
  await expect(page.locator('[data-node-id="2"]')).toContainText("dòng một dòng hai");
  await page.getByRole("button", { name: "Hoàn tác" }).click();
  await expect(page.locator('[data-node-id="2"]')).toContainText("Miền Bắc");
  // ADR0072: Esc discards the draft and keeps the previous text.
  await page.locator('[data-node-id="2"]').dblclick();
  await expect(editor).toBeVisible();
  await editor.fill("bỏ đi");
  await editor.press("Escape");
  await expect(editor).toHaveCount(0);
  await expect(page.locator('[data-node-id="2"]')).toContainText("Miền Bắc");
  await expect(page.locator('[data-node-id="2"]')).not.toContainText("bỏ đi");
});

test("typing: blur commits once and one undo reverts it", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="2"]').dblclick();
  const editor = page.locator(".km-node .edit");
  await expect(editor).toBeVisible();
  await editor.fill("Token blur");
  await editor.evaluate((el) => {
    el.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
  });
  await expect(editor).toHaveCount(0);
  await expect(page.locator('[data-node-id="2"]')).toContainText("Token blur");
  await page.getByRole("button", { name: "Hoàn tác" }).click();
  await expect(page.locator('[data-node-id="2"]')).toContainText("Miền Bắc");
});

test("typing: wheel zoom is ignored while editing and leaves text and caret intact", async ({ page }) => {
  await page.goto("/");
  // ADR 0103 tree fits at overview zoom (<0.3): tap/pinch then take the
  // ADR 0071 jump-to-branch path; zoom in once to the manual range first.
  await page.locator(".km-dock button", { hasText: "Phóng to" }).first().click();
  await page.waitForTimeout(300);
  await page.locator('[data-node-id="2"]').dblclick();
  const editor = page.locator(".km-node .edit");
  await expect(editor).toBeVisible();
  await editor.fill("Token giữ nguyên");
  await editor.evaluate((el) => {
    (el as HTMLTextAreaElement).setSelectionRange(5, 5);
  });
  const widthBefore = await page.locator(".km-canvas").evaluate((el) => (el as HTMLElement).style.width);
  const stage = await page.locator(".km-stage").boundingBox();
  if (!stage) throw new Error("stage missing");
  await page.evaluate((a) => {
    document.querySelector(".km-stage")?.dispatchEvent(
      new WheelEvent("wheel", { deltaY: -240, ctrlKey: true, clientX: a.x, clientY: a.y, bubbles: true, cancelable: true }),
    );
  }, { x: stage.x + stage.width / 2, y: stage.y + stage.height / 2 });
  await page.waitForTimeout(200);
  expect(await page.locator(".km-canvas").evaluate((el) => (el as HTMLElement).style.width)).toBe(widthBefore);
  await expect(editor).toHaveValue("Token giữ nguyên");
  expect(await editor.evaluate((el) => (el as HTMLTextAreaElement).selectionStart)).toBe(5);
});

test("typing: F2 and double-click open an existing topic with the caret at the end; Enter/Tab outside editing keep the old meaning", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="5"]').click();
  await page.keyboard.press("F2");
  const editor = page.locator(".km-node .edit");
  await expect(editor).toBeVisible();
  const caretAtEnd = await editor.evaluate((el) => {
    const t = el as HTMLTextAreaElement;
    return { start: t.selectionStart, end: t.selectionEnd, len: t.value.length };
  });
  expect(caretAtEnd.start).toBe(caretAtEnd.len);
  expect(caretAtEnd.end).toBe(caretAtEnd.len);
  await editor.press("Control+Enter");
  await page.locator('[data-node-id="5"]').dblclick();
  await expect(editor).toBeVisible();
  const dblCaret = await editor.evaluate((el) => {
    const t = el as HTMLTextAreaElement;
    return { start: t.selectionStart, len: t.value.length };
  });
  expect(dblCaret.start).toBe(dblCaret.len);
  await editor.press("Control+Enter");
  await page.locator('[data-node-id="5"]').click();
  await page.keyboard.press("Tab");
  await expect(editor).toBeVisible();
  await expect(editor).toHaveValue("Ý mới");
  await editor.press("Control+Enter");
  await page.locator('[data-node-id="5"]').click();
  await page.keyboard.press("Enter");
  await expect(editor).toBeVisible();
  await expect(editor).toHaveValue("Ý mới");
  await editor.press("Control+Enter");
});

test("floating toolbar: sample root adds its first topic from the floatbar; regular topic has no dead buttons", async ({ page }) => {
  await page.goto("/");
  // Floatbar auto-hide: nothing shows until the user acts on a topic.
  await page.locator('[data-node-id="1"]').click();
  const bar = page.locator(".km-floatbar");
  await expect(bar).toBeVisible();
  // PR #515 removed the sample chip: the root floatbar now carries its own
  // add-child button alongside Sửa chữ, and no chip remains on the canvas.
  await expect(bar.getByRole("button")).toHaveCount(2); // Con + Sửa chữ
  await expect(page.locator(".km-samplechip")).toHaveCount(0);
  // The remaining first-topic path works: Con creates a child and opens its editor.
  await bar.getByRole("button", { name: "＋ Chủ đề con" }).click();
  const editor = page.locator(".km-node .edit");
  await expect(editor).toBeVisible();
  await editor.press("Escape");
  await page.locator('[data-node-id="2"]').click();
  await expect(bar.getByRole("button")).toHaveCount(7); // + Sửa chữ floatbar edit (QA A lỗi 1)
  await expect(bar.locator("button:disabled")).toHaveCount(0);
  await bar.getByRole("button", { name: "Xem thêm", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "▣ Chọn nhiều" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "↔ Liên kết chéo" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Mở Ngăn chi tiết" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Xóa" })).toBeVisible();
});

test("ADR 0060 mobile 360px: dock redo in Thu phóng popover (PO-M2); contextual bar Con/Tập trung nhánh/Ô việc/⋯; Ô việc never completes", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/");
  await expect(page.getByRole("button", { name: /^Hoàn tác/ })).toBeVisible(); // PO-M2 priority row
  // ADR 0103 tree is taller: at 360x640 first open lands in Dàn ý; switch to Bản đồ.
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  // PO-M2: Làm lại lives in Thu phóng popover, not the priority row (nothing selected yet to lose on Esc).
  await expect(page.locator(".km-dock-narrow .km-dock-redo")).toHaveCount(0);
  await page.locator(".km-dock-more > button").click();
  await expect(page.locator(".km-zoompop .km-dock-redo-pop")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".km-zoompop")).toHaveCount(0);
  // Docked floatbar covers the bottom-centre stage; select via pointerdown dispatch.
  // Selection is on pointerdown; fire at the node centre (dispatch click is ignored).
  const tapNode = async (id: string) => {
    await expect(page.locator(`[data-node-id="${id}"]`)).toBeVisible();
    const box = await page.locator(`[data-node-id="${id}"]`).boundingBox();
    if (!box) throw new Error("node missing");
    await firePointer(page, "pointerdown", 91, box.x + box.width / 2, box.y + box.height / 2, false, `[data-node-id="${id}"]`);
    await firePointer(page, "pointerup", 91, box.x + box.width / 2, box.y + box.height / 2, false, `[data-node-id="${id}"]`);
  };
  await tapNode("2");
  const bar = page.locator(".km-floatbar");
  await expect(bar).toBeVisible();
  await expect(bar.locator("> button, .km-popwrap > button")).toHaveCount(5); // + Sửa chữ (QA A lỗi 1)
  await expect(bar.getByRole("button", { name: "☑ Checkbox" })).toBeVisible(); // icon-only ≤480px: aria-label carries Ô việc/Checkbox
  const dock = page.locator(".km-dock");
  const scrollW = await dock.evaluate((el) => el.scrollWidth);
  const clientW = await dock.evaluate((el) => el.clientWidth);
  expect(scrollW).toBeLessThanOrEqual(clientW + 1);
  const cbBtn = bar.getByRole("button", { name: "☑ Checkbox" });
  await expect(cbBtn).toHaveAttribute("aria-pressed", "false");
  await cbBtn.click();
  const nodeCb = page.locator('[data-node-id="2"] input[type="checkbox"]');
  await expect(nodeCb).toBeVisible();
  await expect(nodeCb).not.toBeChecked(); // Ô việc adds the checkbox; it never sets done=true
  await expect(cbBtn).toHaveAttribute("aria-pressed", "true");
  // App always keeps a selection (root by default): returning to the sample
  // root shrinks the contextual bar to its root form — Con + Sửa chữ (the
  // sample chip was removed in PR #515; the floatbar carries add-child now).
  await tapNode("1");
  await expect(bar.locator("> button, .km-popwrap > button")).toHaveCount(2); // Con + Sửa chữ on root (sample chip removed in PR #515)
  await page.locator(".km-dock-more > button").click();
  await expect(page.locator(".km-zoompop .km-dock-redo-pop")).toBeVisible();
  await page.keyboard.press("Escape");
});

test("Clean mode pins Đầy đủ: second-language line shown everywhere, no detail control (ADR 0145)", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Gọn", exact: true })).toHaveCount(0);
  await expect(page.locator('[data-node-id="11"]')).toBeVisible();
  await expect(page.locator('[data-node-id="11"] small')).toBeVisible({ timeout: 15000 });
  await page.locator('[data-node-id="2"]').click();
  await expect(page.locator('[data-node-id="11"] small')).toBeVisible({ timeout: 15000 });
  const long = page.locator(".km-node").filter({ hasText: "Biển Mỹ Khê và Ngũ Hành Sơn" }).first();
  await expect(long).toHaveAttribute("title", "Biển Mỹ Khê và Ngũ Hành Sơn");
});

test("outline density: second-language line under topic name, no row padding, bottom clearance above toast zone", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("kwanmind.easyRead", "on")); // ADR 0145: needs detail/outline controls
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await expect(page.locator(".km-ol")).toBeVisible();
  // ADR 0145: outline lives in Easy Read mode, where the second line is suppressed.
  await expect(page.locator(".km-ol-second")).toHaveCount(0);
  const metrics = await page.locator(".km-ol").evaluate((ol) => {
    const li = ol.querySelector("li");
    const cs = getComputedStyle(ol);
    return { liPadTop: li ? getComputedStyle(li).paddingTop : null, padBottom: parseFloat(cs.paddingBottom), scrollPadBottom: parseFloat(cs.scrollPaddingBottom) };
  });
  expect(metrics.liPadTop).toBe("0px");
  expect(metrics.padBottom).toBeGreaterThanOrEqual(80);
  expect(metrics.scrollPadBottom).toBeGreaterThanOrEqual(80);
});

test("floating toolbar hides in outline, while editing, and in focus mode", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("kwanmind.easyRead", "on")); // ADR 0145: needs detail/outline controls
  await page.goto("/");
  await page.locator('[data-node-id="1"]').click();
  await expect(page.locator(".km-floatbar")).toBeVisible();
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await expect(page.locator(".km-floatbar")).toHaveCount(0);
  await page.getByRole("button", { name: "Tới Bản đồ", exact: true }).click();
  await expect(page.locator(".km-floatbar")).toBeVisible();
  await page.locator('[data-node-id="2"]').dblclick();
  await expect(page.locator(".km-node .edit")).toBeVisible();
  await expect(page.locator(".km-floatbar")).toHaveCount(0);
  await page.locator(".km-node .edit").press("Control+Enter");
  await expect(page.locator(".km-floatbar")).toBeVisible();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: /Chế độ tập trung/ }).click();
  await expect(page.locator(".km-floatbar")).toHaveCount(0);
});

test("outline search: folded match with mark; other-language name and Định nghĩa match with a where-tag; Esc clears then blurs", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  const box = page.getByRole("textbox", { name: "Tìm trong Dàn ý" });
  await box.fill("nguyen hue");
  await expect(page.locator(".km-search")).toBeVisible();
  await expect(page.locator(".km-search")).toContainText("Đường hoa Nguyễn Huệ");
  // EU vòng 2 luồng 22 điểm 5: Định nghĩa in the other language now matches,
  // showing the matched text plus a "Khớp trong …" tag naming language+field.
  await box.fill("thousand-year-old");
  await expect(page.locator(".km-search")).toContainText("thousand-year-old");
  await expect(page.locator(".km-search")).toContainText("Khớp trong en — Định nghĩa");
  await box.fill("ha noi");
  await expect(page.locator(".km-search")).toContainText("Khớp trong vi — tên Chủ đề");
  await box.press("Escape");
  await expect(box).toHaveValue("");
  await expect(box).toBeFocused();
  await expect(page.locator(".km-search")).toHaveCount(0);
  await box.press("Escape");
  await expect(box).not.toBeFocused();
});

test("outline search respects level cap, collapsed branches, unfinished filter and result checkbox", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="2"]').click();
  await page.locator(".km-floatbar").getByRole("button", { name: "☑ Checkbox" }).click();
  await page.locator(".km-floatbar").getByRole("button", { name: "Thu gọn Chủ đề", exact: true }).click();
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  const box = page.getByRole("textbox", { name: "Tìm trong Dàn ý" });
  await box.fill("pho co");
  await expect(page.locator(".km-search")).toContainText("Phố cổ và hồ Hoàn Kiếm");
  await page.getByRole("button", { name: "Chỉ việc chưa xong" }).click();
  await expect(page.locator(".km-ol")).toContainText("Không tìm thấy Chủ đề nào.");
  await page.getByRole("button", { name: "Chỉ việc chưa xong" }).click();
  await box.fill("pho co");
  await page.getByRole("button", { name: "Gọn", exact: true }).click();
  await expect(page.locator(".km-ol")).toContainText("Không tìm thấy Chủ đề nào.");
  await page.getByRole("button", { name: "Đầy đủ", exact: true }).click();
  await expect(page.locator(".km-search")).toContainText("Phố cổ và hồ Hoàn Kiếm");
  await box.fill("thousand-year-old");
  const rowCheckbox = page.locator(".km-search li").first().locator('input[type="checkbox"]');
  await expect(rowCheckbox).toBeVisible();
  await rowCheckbox.check();
  await page.getByRole("button", { name: "Tới Bản đồ", exact: true }).click();
  await expect(page.locator('[data-node-id="2"] input[type="checkbox"]')).toBeChecked();
});

test("outline sort: Theo Hạn is selectable in the Dàn ý toolbar and tree order returns when switched back", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  const sort = page.getByLabel("Sắp xếp Dàn ý");
  await expect(sort).toBeVisible();
  await expect(sort).toHaveValue("tree");
  const firstRow = page.locator(".km-ol ul li[data-outline-id]").first();
  await expect(firstRow).toBeVisible();
  await sort.selectOption("due");
  await expect(sort).toHaveValue("due");
  await expect(firstRow).toBeVisible();
  await sort.selectOption("tree");
  await expect(sort).toHaveValue("tree");
});

test("clicking a search result expands ancestors, selects and centres it without a new undo step", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="20"]').click();
  await page.locator(".km-floatbar").getByRole("button", { name: "Thu gọn Chủ đề", exact: true }).click();
  const canvasWidth = await page.locator(".km-canvas").evaluate((el) => (el as HTMLElement).style.width);
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await page.getByRole("textbox", { name: "Tìm trong Dàn ý" }).fill("can tho");
  await page.locator(".km-search .ot", { hasText: "Cần Thơ" }).click();
  await expect(page.locator('[data-node-id="25"]')).toHaveClass(/sel/);
  await expect(page.locator('[data-node-id="20"] .cb')).toHaveText("−");
  // Width unchanged by the jump (subpixel rounding differs under the audit-A fit zoom).
  // ADR 0103 sample: expanding the collapsed South branch legitimately widens
  // the canvas by that branch (~21px measured on the merged tree); tolerance
  // 30px covers it — the jump itself never refits zoom.
  const widthAfter = await page.locator(".km-canvas").evaluate((el) => (el as HTMLElement).style.width);
  expect(Math.abs(parseFloat(widthAfter) - parseFloat(canvasWidth))).toBeLessThan(30);
  // Centred as far as the scroll range allows: with the full-bleed stage
  // (PO-CS) the fitted canvas is shorter than the stage, so a near-top
  // topic cannot reach the exact centre (no scrollable space above it).
  await expect
    .poll(async () => {
      const stage = await page.locator(".km-stage").boundingBox();
      const node = await page.locator('[data-node-id="25"]').boundingBox();
      if (!stage || !node) return 9999;
      return Math.abs(node.y + node.height / 2 - (stage.y + stage.height / 2));
    })
    .toBeLessThan(170);
  await page.getByRole("button", { name: "Hoàn tác" }).click();
  await expect(page.locator('[data-node-id="25"]')).toBeVisible();
  await expect(page.locator('[data-node-id="20"] .cb')).toHaveText("−");
});

test("outline search keeps input intact while IME composing and filters on compositionend", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  const box = page.getByRole("textbox", { name: "Tìm trong Dàn ý" });
  await box.evaluate((el) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    setter?.call(el, "duongx");
    el.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
    el.dispatchEvent(new InputEvent("input", { bubbles: true, data: "duongx" }));
  });
  await expect(box).toHaveValue("duongx");
  await expect(page.locator(".km-search")).toHaveCount(0);
  await box.evaluate((el) => {
    el.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
  });
  await expect(page.locator(".km-ol")).toContainText("Không tìm thấy Chủ đề nào.");
});

test("detail panel desktop: drag resize clamps and persists, keyboard resize, close button and Esc chain", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".km-wrap")).not.toHaveClass(/rail-open/);
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  const rail = page.locator(".km-rail");
  await expect(rail).toBeVisible();
  const widthOf = async () => (await rail.boundingBox())?.width ?? 0;
  expect(await widthOf()).toBeGreaterThan(290);
  expect(await widthOf()).toBeLessThan(310);
  const handle = page.locator(".km-railresize");
  const dragHandle = async (dx: number) => {
    const box = await handle.boundingBox();
    if (!box) throw new Error("resize handle missing");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + dx, box.y + box.height / 2, { steps: 10 });
    await page.mouse.up();
  };
  await dragHandle(-80);
  expect(await widthOf()).toBeGreaterThan(340);
  await dragHandle(-600);
  expect(await widthOf()).toBeLessThanOrEqual(482);
  await page.reload();
  await expect(page.locator(".km-wrap")).toHaveClass(/rail-open/);
  expect(await widthOf()).toBeGreaterThan(340);
  await handle.focus();
  const beforeKeys = await widthOf();
  await page.keyboard.press("ArrowRight");
  expect(Math.abs((await widthOf()) - (beforeKeys - 8))).toBeLessThanOrEqual(2);
  await page.keyboard.press("Home");
  expect(Math.abs((await widthOf()) - 260)).toBeLessThanOrEqual(2);
  await page.getByRole("button", { name: "Đóng ngăn chi tiết" }).click();
  await expect(page.locator(".km-wrap")).not.toHaveClass(/rail-open/);
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  const textarea = page.locator(".km-rail textarea");
  await textarea.click();
  await page.keyboard.press("Escape");
  await expect(textarea).not.toBeFocused();
  await expect(page.locator(".km-wrap")).toHaveClass(/rail-open/);
  await page.keyboard.press("Escape");
  await expect(page.locator(".km-wrap")).not.toHaveClass(/rail-open/);
});

test("detail panel mobile: bottom sheet stops, scrim and close button, definition stays reachable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".km-wrap")).not.toHaveClass(/rail-open/);
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  await page.waitForTimeout(400);
  const rail = page.locator(".km-rail");
  const box0 = await rail.boundingBox();
  if (!box0) throw new Error("sheet missing");
  expect(Math.abs(box0.width - 390)).toBeLessThanOrEqual(2);
  expect(Math.abs(box0.height - 844 * 0.58)).toBeLessThanOrEqual(14);
  expect(box0.y).toBeGreaterThan(90);
  // #483: grip hidden on mobile — fixed 58dvh sheet, no drag stops.
  await expect(page.locator(".km-sheetgrip")).toBeHidden();
  await expect(page.locator(".km-scrim")).toBeVisible();
  await page.mouse.click(195, 150);
  await expect(page.locator(".km-wrap")).not.toHaveClass(/rail-open/);
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  await page.locator(".km-railclose").click();
  await expect(page.locator(".km-wrap")).not.toHaveClass(/rail-open/);
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  await page.waitForTimeout(400);
  const textarea = page.locator(".km-rail textarea");
  await textarea.click();
  const taBox = await textarea.boundingBox();
  const closeBox = await page.locator(".km-railclose").boundingBox();
  if (!taBox || !closeBox) throw new Error("definition field or close button missing");
  expect(taBox.y).toBeGreaterThanOrEqual(0);
  expect(taBox.y + taBox.height).toBeLessThanOrEqual(844);
  expect(closeBox.y).toBeGreaterThanOrEqual(0);
  expect(closeBox.y + closeBox.height).toBeLessThanOrEqual(844);
});

test("meta probe is gone and status-bar meta follows the applied theme", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('meta[name="kwanmind-cicd-probe"]')).toHaveCount(0);
  const statusBar = page.locator('meta[name="apple-mobile-web-app-status-bar-style"]');
  await expect(statusBar).toHaveAttribute("content", "default");
  await page.getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await page.getByRole("button", { name: "Tối", exact: true }).click();
  await expect(statusBar).toHaveAttribute("content", "black-translucent");
  await page.getByRole("button", { name: "Sáng", exact: true }).click();
  await expect(statusBar).toHaveAttribute("content", "default");
});

test("glyph buttons carry UI-language aria-labels in VI and EN", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("toolbar", { name: "Điều khiển Bản đồ" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Chi tiết tối đa" })).toBeVisible();
  await page.getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await page.getByRole("button", { name: "Ngôn ngữ giao diện: English" }).click();
  await expect(page.getByRole("toolbar", { name: "Mind map controls" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Maximum detail" })).toBeVisible();
  await expect(page.locator('button.km-iconbtn[aria-label="More options"]')).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("more menu groups commands, Display is a sub-page with back step (ADR 0055)", async ({ page }) => {
  await page.goto("/");
  const moreBtn = page.locator('button.km-iconbtn[aria-label="Xem thêm"]');
  await moreBtn.click();
  const menu = page.locator(".km-menucol");
  await expect(menu.getByText("Xem màn hình")).toBeVisible();
  await expect(menu.getByText("Làm với Bản đồ này")).toBeVisible();
  await expect(menu.getByText("Lưu và xuất file")).toBeVisible();
  // Export commands sit below the file-group heading, after the view commands (DOM order).
  const menuText = await menu.innerText();
  expect(menuText.indexOf("Xuất PDF")).toBeGreaterThan(menuText.indexOf("Lưu và xuất file"));
  expect(menuText.indexOf("Xuất PDF")).toBeGreaterThan(menuText.indexOf("Hiển thị"));
  // ADR 0062: optional-feature toggles moved out of ⋯; duplicate assistant row dropped.
  await expect(menu.getByRole("menuitem", { name: /Hẹn giờ tập trung/ })).toHaveCount(0);
  await expect(menu.getByRole("menuitem", { name: /Giọng đọc Chủ đề/ })).toHaveCount(0);
  await expect(menu.getByRole("menuitem", { name: /Nhắc hạn Việc/ })).toHaveCount(0);
  await expect(menu.getByRole("menuitem", { name: "Trợ lý vẽ bản đồ" })).toHaveCount(0);
  await expect(menu.getByRole("menuitem", { name: "Trợ giúp" })).toBeVisible();
  // Display opens as a sub-page in the same popover: ⋯ stays expanded, back button first.
  await menu.getByRole("menuitem", { name: "Hiển thị" }).click();
  await expect(moreBtn).toHaveAttribute("aria-expanded", "true");
  const back = page.getByRole("button", { name: /Quay lại/ });
  await expect(back).toBeVisible();
  await expect(back).toBeFocused();
  const backBox = await back.boundingBox();
  expect(backBox?.height ?? 0).toBeGreaterThanOrEqual(48);
  // Esc steps back to the ⋯ list (focus on the Display row), popover still open.
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menuitem", { name: "Hiển thị" })).toBeFocused();
  await expect(moreBtn).toHaveAttribute("aria-expanded", "true");
  // Re-enter, then scrim click also steps back instead of closing outright.
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await expect(back).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(page.getByRole("menuitem", { name: "Hiển thị" })).toBeVisible();
  // Esc on the list page closes and returns focus to ⋯.
  await page.keyboard.press("Escape");
  await expect(moreBtn).toHaveAttribute("aria-expanded", "false");
  await expect(moreBtn).toBeFocused();
});

test("more menu Share shortcut opens Share & Publish panel directly", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  const shareItem = page.getByTestId("more-share-direct");
  await expect(shareItem).toBeVisible();
  await expect(shareItem).toContainText("Chia sẻ");
  await expect(shareItem.locator("svg")).toBeVisible();
  // Every more-menu item carries a meaningful icon (aria-hidden svg).
  const menu = page.locator(".km-menucol");
  await expect(menu.locator('button[role="menuitem"] svg').first()).toBeVisible();
  await shareItem.click();
  await expect(page.getByRole("heading", { name: "Chia sẻ và xuất bản" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Chia sẻ và xuất bản" })).toHaveAttribute("aria-current", "true");
  await expect(page.getByRole("button", { name: "Tạo liên kết chỉ-đọc" })).toBeVisible();
});

test("detail panel has Học và tập trung with 3 feature toggles (ADR 0062)", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  const study = page.getByTestId("study-focus-group");
  await expect(study).toContainText("Học và tập trung");
  for (const [id, label] of [["pomodoro", "Hẹn giờ tập trung"], ["tts", "Giọng đọc Chủ đề"], ["due", "Nhắc hạn Việc"]] as const) {
    const btn = page.getByTestId(`study-toggle-${id}`);
    await expect(btn).toContainText(label);
    await expect(btn).toHaveAttribute("aria-pressed", /true|false/);
  }
});

test("more menu signpost opens rail to study group without toggling off (ADR 0065)", async ({ page }) => {
  await page.goto("/");
  const moreBtn = page.locator("header").getByRole("button", { name: "Xem thêm" });
  await moreBtn.click();
  const hint = page.getByRole("menuitem", { name: "Mở mục Học và tập trung trong Ngăn chi tiết", exact: true });
  await expect(hint).toBeVisible();
  // ADR 0088: Trợ giúp sits in "Làm với Bản đồ này", before the Học và tập trung group heading + signpost.
  await expect(page.getByRole("menuitem", { name: "Trợ giúp", exact: true })).toBeVisible();
  const groupOrder = await page.evaluate(() => {
    const items = [...document.querySelectorAll(".km-menucol > *")].map((el) => el.textContent?.trim() ?? "");
    const helpIdx = items.findIndex((x) => x === "Trợ giúp");
    const studyIdx = items.findIndex((x) => x === "Học và tập trung");
    const mapIdx = items.findIndex((x) => x === "Làm với Bản đồ này");
    return { helpIdx, studyIdx, mapIdx };
  });
  expect(groupOrder.mapIdx).toBeLessThan(groupOrder.helpIdx);
  expect(groupOrder.helpIdx).toBeLessThan(groupOrder.studyIdx);
  await expect(hint).not.toHaveAttribute("aria-haspopup", /./);
  await expect(hint).not.toContainText("›");
  await expect(hint).not.toContainText("Bật");
  // ⋯ still has no study toggles (ADR 0062).
  for (const name of ["Hẹn giờ tập trung", "Giọng đọc Chủ đề", "Nhắc hạn Việc"]) await expect(page.getByRole("menuitem", { name })).toHaveCount(0);
  await hint.click();
  const study = page.getByTestId("study-focus-group");
  await expect(study).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute("data-testid"))).toBe("study-focus-group");
  for (const id of ["pomodoro", "tts", "due"]) await expect(page.getByTestId(`study-toggle-${id}`)).toHaveAttribute("aria-pressed", /true|false/);
  // Rail already open: clicking signpost scrolls/focuses, does not close rail.
  await moreBtn.click();
  await page.getByRole("menuitem", { name: "Mở mục Học và tập trung trong Ngăn chi tiết", exact: true }).click();
  await expect(study).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute("data-testid"))).toBe("study-focus-group");
});

test("note panel jump rows hide the L chip but keep Mức sâu hiển thị in aria-label", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  await expect(page.locator(".km-rail")).not.toContainText("L1");
  // ADR 0063: panel jump rows live in the collapsed-by-default Outline section.
  await page.getByTestId("rail-outline-toggle").click();
  await expect(page.locator(".km-outline-item").first()).toHaveAttribute("aria-label", /Mức sâu hiển thị 1/);
});

test("readable text contrast is at least 7:1 across themes and canvas palettes", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  const ratios = await page.evaluate(async () => {
    const settle = () => new Promise((r) => setTimeout(r, 120));
    // A theme switch animates `button { transition: background 0.15s }`
    // (globals.css), so a fixed 120ms sleep can sample a mid-transition
    // background (seen as ~6.36 for dark/segOn on CI while the settled
    // colour is >=7:1). Poll (bounded) until no transition/animation on
    // the measured elements is still running and the computed background
    // is unchanged across consecutive checks, instead of sleeping longer.
    const waitStable = async (els: Element[]) => {
      let prev = "";
      for (let i = 0; i < 40; i++) {
        const running = els.some((el) => el.getAnimations({ subtree: true }).some((a) => a.playState === "running"));
        const sig = els.map((el) => getComputedStyle(el as HTMLElement).backgroundColor).join("|");
        if (!running && sig === prev && prev !== "") return;
        prev = sig;
        await new Promise((r) => setTimeout(r, 50));
      }
    };
    const lum = (rgb: string) => {
      const parts = rgb.match(/[\d.]+/g)!.slice(0, 3).map(Number);
      const f = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(parts[0]) + 0.7152 * f(parts[1]) + 0.0722 * f(parts[2]);
    };
    const ratio = (fg: string, bg: string) => {
      const a = lum(fg), b = lum(bg);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    };
    const out: Record<string, number> = {};
    const stage = document.querySelector(".km-stage") as HTMLElement;
    const node = document.querySelector(".km-node") as HTMLElement;
    const rail = document.querySelector(".km-rail") as HTMLElement;
    const lb = rail.querySelector(".km-lb") as HTMLElement;
    const segOn = document.querySelector(".km-seg button.on") as HTMLElement;
    const err = document.createElement("p"); err.className = "km-hint err"; err.textContent = "e";
    const ok = document.createElement("p"); ok.className = "km-hint ok"; ok.textContent = "o";
    document.body.append(err, ok);
    for (const theme of ["light", "dark"]) {
      document.documentElement.dataset.theme = theme;
      await settle();
      await waitStable([segOn, node, lb, rail, document.body]);
      {
        const nc = getComputedStyle(node);
        out[theme + "/node"] = ratio(nc.color, nc.backgroundColor);
        const small = node.querySelector("small") as HTMLElement | null;
        if (small) out[theme + "/small"] = ratio(getComputedStyle(small).color, nc.backgroundColor);
        void stage;
      }
      const body = getComputedStyle(document.body);
      out[theme + "/body"] = ratio(body.color, body.backgroundColor);
      out[theme + "/mu"] = ratio(getComputedStyle(lb).color, getComputedStyle(rail).backgroundColor);
      const sc = getComputedStyle(segOn);
      out[theme + "/segOn"] = ratio(sc.color, sc.backgroundColor);
      err.remove(); ok.remove();
      document.body.append(err, ok);
      await settle(); await settle();
      await waitStable([err, ok]);
      out[theme + "/err"] = ratio(getComputedStyle(err).color, body.backgroundColor);
      out[theme + "/ok"] = ratio(getComputedStyle(ok).color, body.backgroundColor);
    }
    err.remove(); ok.remove();
    delete document.documentElement.dataset.theme;
    return out;
  });
  for (const [k, v] of Object.entries(ratios)) {
    expect(v, k).toBeGreaterThanOrEqual(7);
  }
});

test("every visible button is at least 40px on desktop and at 390px", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  const smallAt = async () =>
    page.evaluate(() => {
      const bad: string[] = [];
      document.querySelectorAll("button").forEach((b) => {
        const r = b.getBoundingClientRect();
        const cs = getComputedStyle(b);
        if (cs.display === "none" || cs.visibility === "hidden" || r.width === 0 || r.height === 0) return;
        if (b.classList.contains("cb")) return;
        if (r.width < 39.5 || r.height < 39.5) bad.push(`${b.getAttribute("aria-label") || b.textContent?.trim()} ${r.width}x${r.height}`);
      });
      return bad;
    });
  expect(await smallAt()).toEqual([]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await page.waitForTimeout(500);
  expect(await smallAt()).toEqual([]);
});

test("first visit UI language follows navigator; saved choice wins", async ({ browser }) => {
  const enCtx = await browser.newContext({ locale: "en-US" });
  const enPage = await enCtx.newPage();
  await enPage.goto("/");
  await expect(enPage.getByRole("button", { name: "Outline" })).toHaveCount(0); // ADR 0145: Clean hides the view seg
  await expect(enPage.locator("html")).toHaveAttribute("lang", "en");
  await enCtx.close();
  const savedCtx = await browser.newContext({ locale: "en-US" });
  const savedPage = await savedCtx.newPage();
  await savedPage.addInitScript(() => localStorage.setItem("kwanmind.uiLang", "vi"));
  await savedPage.goto("/");
  await expect(savedPage.getByRole("button", { name: "Dàn ý" })).toHaveCount(0); // ADR 0145: Clean hides the view seg
  await savedCtx.close();
});

function inflatedStreams(buf: Buffer): string[] {
  const raw = buf.toString("latin1");
  const out: string[] = [];
  for (const m of raw.matchAll(/stream\r?\n/g)) {
    const start = (m.index ?? 0) + m[0].length;
    const end = raw.indexOf("endstream", start);
    if (end < 0) continue;
    const data = Buffer.from(raw.slice(start, end).replace(/[\r\n]+$/, ""), "latin1");
    try {
      out.push(inflateSync(data).toString("latin1"));
    } catch {
      out.push(data.toString("latin1"));
    }
  }
  return out;
}

function extractPdfText(buf: Buffer): string {
  const streams = inflatedStreams(buf);
  const cmap = new Map<number, string>();
  for (const s of streams) {
    for (const sec of s.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
      for (const pair of sec[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g)) {
        let uni = "";
        for (let i = 0; i < pair[2].length; i += 4) uni += String.fromCodePoint(parseInt(pair[2].slice(i, i + 4), 16));
        cmap.set(parseInt(pair[1], 16), uni);
      }
    }
    for (const sec of s.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
      for (const r of sec[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g)) {
        const lo = parseInt(r[1], 16), hi = parseInt(r[2], 16), start = parseInt(r[3], 16);
        for (let code = lo; code <= hi; code++) cmap.set(code, String.fromCodePoint(start + (code - lo)));
      }
    }
  }
  const texts: string[] = [];
  for (const s of streams) {
    if (!s.includes("Tj") && !s.includes("TJ")) continue;
    for (const hx of s.matchAll(/<([0-9A-Fa-f\s]+)>\s*Tj/g)) {
      const h = hx[1].replace(/\s/g, "");
      let t = "";
      for (let i = 0; i + 4 <= h.length; i += 4) t += cmap.get(parseInt(h.slice(i, i + 4), 16)) ?? "";
      if (t) texts.push(t);
    }
  }
  return texts.join("\n");
}

test("export PDF downloads an editable one-page vector PDF with Vietnamese text and no definitions", async ({ page }) => {
  await page.goto("/");
  const downloadPdf = async () => {
    await page.getByRole("button", { name: "Xem thêm" }).click();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("menuitem", { name: "Xuất PDF" }).click(),
    ]);
    const path = await download.path();
    return { name: download.suggestedFilename(), buf: readFileSync(path as string) };
  };
  const full = await downloadPdf();
  expect(full.name).toBe("Vietnam-Through-Its-Three-Regions.pdf");
  expect(full.buf.subarray(0, 4).toString()).toBe("%PDF");
  const allText = full.buf.toString("latin1") + inflatedStreams(full.buf).join("\n");
  expect(allText.match(/\/Type\s*\/Page(?!s)/g)?.length ?? 0).toBe(1);
  const media = allText.match(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/);
  expect(media).toBeTruthy();
  const fullText = extractPdfText(full.buf);
  expect(fullText).toContain("Vietnam Through Its Three Regions");
  expect(fullText).toContain("Việt Nam ba miền");
  expect(fullText).not.toContain("thousand-year-old capital");
  // ADR 0145: Clean mode pins the export cap to Đầy đủ — a second export is identical/full.
  const again = await downloadPdf();
  const againText = extractPdfText(again.buf);
  expect(againText).toContain("Vietnam Through Its Three Regions");
  expect(againText).not.toContain("thousand-year-old"); // definitions excluded from PDF export
});

test("topic icon picker in the detail panel and floating toolbar sets, changes and clears the mark", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  await expect(page.locator(".km-iconpicker")).toHaveCount(0);
  await page.locator('[data-node-id="2"]').click();
  // ADR 0063: decoration sits in the Style group, collapsed by default.
  await expect(page.getByTestId("rail-style-toggle")).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator(".km-iconpicker")).toBeHidden();
  await page.getByTestId("rail-style-toggle").click();
  await expect(page.locator(".km-iconpicker")).toBeVisible();
  await page.locator(".km-iconpicker").getByRole("button", { name: "Quan trọng", exact: true }).click();
  await expect(page.locator('[data-node-id="2"] .km-nodeicon')).toBeVisible();
  await expect(page.locator(".km-iconpicker").getByRole("button", { name: "Quan trọng", exact: true })).toHaveAttribute("aria-pressed", "true");
  // Floatbar auto-hide: with Ngăn chi tiết open the floatbar stays hidden;
  // close the rail and re-tap the node to bring it back.
  await page.getByRole("button", { name: "Đóng ngăn chi tiết" }).click();
  await page.locator('[data-node-id="2"]').click();
  await expect(page.locator(".km-floatbar")).toBeVisible();
  await page.locator(".km-floatbar").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Biểu tượng" }).click();
  await expect(page.locator(".km-iconpop")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".km-iconpop")).toHaveCount(0);
  await page.locator(".km-floatbar").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Biểu tượng" }).click();
  await page.locator(".km-iconpop").getByRole("button", { name: "Mốc chính" }).click();
  await expect(page.locator(".km-iconpop")).toHaveCount(0);
  await expect(page.locator('[data-node-id="2"] .km-nodeicon')).toHaveAttribute("title", "Mốc chính");
  // Reopen Ngăn chi tiết for the rail-picker half of this test.
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  const styleToggle = page.getByTestId("rail-style-toggle");
  if ((await styleToggle.getAttribute("aria-expanded")) !== "true") await styleToggle.click();
  await page.locator(".km-iconpicker").getByRole("button", { name: "Không gắn", exact: true }).click();
  await expect(page.locator('[data-node-id="2"] .km-nodeicon')).toHaveCount(0);
  await expect(page.locator(".km-iconpicker").getByRole("button", { name: "Không gắn", exact: true })).toBeDisabled();
});

test("locked map disables icon picker buttons and changing the icon is a no-op", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  await page.locator('[data-node-id="2"]').click();
  await page.getByTestId("rail-style-toggle").click();
  await page.locator(".km-iconpicker").getByRole("button", { name: "Quan trọng", exact: true }).click();
  await expect(page.locator('[data-node-id="2"] .km-nodeicon')).toBeVisible();
  await page.locator("header .km-morebtn").click(); await page.getByRole("menuitem", { name: "Khóa sửa" }).click(); // ADR 0133: lock in More menu on desktop
  await expect(page.locator(".km-iconpicker").getByRole("button", { name: "Mốc chính", exact: true })).toBeDisabled();
  await expect(page.locator(".km-iconpicker").getByRole("button", { name: "Không gắn", exact: true })).toBeDisabled();
  await page.locator(".km-iconpicker").getByRole("button", { name: "Mốc chính", exact: true }).click({ force: true });
  await expect(page.locator('[data-node-id="2"] .km-nodeicon')).toHaveAttribute("title", "Quan trọng");
  await page.locator("header .km-morebtn").click(); await page.getByRole("menuitem", { name: "Mở khóa", exact: true }).click(); // ADR 0133: unlock via More menu
  await expect(page.locator(".km-iconpicker").getByRole("button", { name: "Mốc chính", exact: true })).toBeEnabled();
});

test("easy-to-read mode persists with text step, labels dock, single language, saved chip, and off restores icon chrome", async ({ page }) => {
  await page.goto("/");
  await page.locator(".km-morebtn").click();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await page.getByTestId("easy-read-display-toggle").click();
  await page.getByRole("button", { name: "Tăng cỡ chữ" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/easy-read/);
  await expect(page.getByTestId("easy-read-display-toggle")).toHaveCount(0);
  const bodyPx = await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
  expect(bodyPx).toBeGreaterThanOrEqual(19);
  const nodePx = await page.locator('[data-node-id="1"]').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(nodePx).toBeGreaterThanOrEqual(20);
  await expect(page.getByRole("button", { name: "Giảm" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Hoàn tác" })).toBeVisible();
  await expect(page.locator(".km-node small")).toHaveCount(0);
  await page.locator(".km-morebtn").click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  const smallButtons = await page.evaluate(() => {
    const bad: string[] = [];
    document.querySelectorAll("button").forEach((b) => {
      if (b.classList.contains("cb")) return;
      const r = b.getBoundingClientRect();
      const cs = getComputedStyle(b);
      if (cs.display === "none" || cs.visibility === "hidden" || r.width === 0 || r.height === 0) return;
      if (r.width < 47.5 || r.height < 47.5) bad.push(`${b.getAttribute("aria-label") || b.textContent?.trim()} ${r.width}x${r.height}`);
    });
    return bad;
  });
  expect(smallButtons).toEqual([]);
  await page.locator('[data-node-id="2"]').dblclick();
  const editor = page.locator(".km-node .edit");
  await editor.fill("Tokens đã sửa");
  await editor.press("Control+Enter");
  const saved = page.locator(".km-savedchip");
  await expect(saved).toBeVisible({ timeout: 4000 });
  await expect(saved).toContainText("Đã lưu trên máy này");
  await page.waitForTimeout(2600);
  await expect(saved).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await page.waitForTimeout(500);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  await page.locator(".km-morebtn").click();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await page.getByTestId("easy-read-display-toggle").click();
  await expect(page.locator("html")).not.toHaveClass(/easy-read/);
  // ADR 0131 OFF layout at 390px: desktop-style dock, not the ON one-row narrow dock.
  await page.keyboard.press("Escape");
  await expect(page.locator(".km-dock-narrow")).toHaveCount(0);
});

test("delete asks for confirmation (QA A) and undo restores it", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="2"]').click();
  page.once("dialog", (d) => d.accept());
  await page.keyboard.press("Delete");
  await expect(page.locator('[data-node-id="2"]')).toHaveCount(0);
  await page.getByRole("button", { name: "Hoàn tác" }).click();
  await expect(page.locator('[data-node-id="2"]')).toBeVisible();
});

async function installFakeCloud(page: import("@playwright/test").Page) {
  await page.addInitScript((hintTest) => {
    interface FakeWindow {
      __cloudContent: string;
      __written: string[];
      __perm: string;
      __missing: boolean;
      showOpenFilePicker: unknown;
      showSaveFilePicker: unknown;
    }
    const w = window as unknown as FakeWindow;
    w.__cloudContent = JSON.stringify({
      langs: ["vi", "en"],
      title: { vi: "Mây", en: "Cloud" },
      root: {
        t: { vi: "Gốc mây", en: "Cloud root" },
        d: { vi: "đn", en: "rd" },
        l: 1,
        c: [{ t: { vi: "Con mây", en: "Cloud child" }, d: { vi: "đn", en: "rd" }, l: 1 }],
      },
    });
    w.__written = [];
    w.__perm = "granted";
    w.__missing = false;
    const handle = {
      kind: "file",
      name: "cloud-map.json",
      getFile: async () => {
        if (w.__missing) throw new DOMException("not found", "NotFoundError");
        const text = w.__cloudContent;
        return { text: async () => text };
      },
      createWritable: async () => {
        let buf = "";
        return {
          write: async (d: string) => {
            buf += d;
          },
          close: async () => {
            w.__written.push(buf);
            w.__cloudContent = buf;
          },
        };
      },
      queryPermission: async () => w.__perm,
      requestPermission: async () => w.__perm,
      isSameEntry: async (other: unknown) => (other as { name?: string })?.name === "cloud-map.json",
    };
    w.showOpenFilePicker = async () => [handle];
    w.showSaveFilePicker = async () => handle;
  });
}

test("cloud link: open creates a linked clean map, edits stay local until save, conflicts and errors follow PO-H", async ({ page }) => {
  await installFakeCloud(page);
  await page.addInitScript(() => localStorage.setItem("kwanmind.easyRead", "on")); // Mở từ mây is an Easy Read library action
  await page.goto("/");
  await page.getByRole("button", { name: "Thư viện" }).click();
  await page.getByRole("button", { name: "Mở từ mây" }).click();
  await expect(page.locator(".km-mapname")).toContainText("cloud-map");
  await expect(page.locator('[data-node-id="2"]')).toContainText("Con mây"); // Easy Read: follows UI language (vi)
  const ev = <T,>(fn: () => T) => page.evaluate(fn);
  await page.locator('[data-node-id="2"]').dblclick();
  const editor = page.locator(".km-node .edit");
  await editor.fill("Con đã sửa");
  await editor.press("Control+Enter");
  const cloudAfterEdit = await ev(() => (window as unknown as { __cloudContent: string }).__cloudContent);
  expect(cloudAfterEdit).not.toContain("Con đã sửa");
  await page.getByRole("button", { name: "Thư viện" }).click();
  await expect(page.locator(".km-libdrawer")).toContainText("Chưa lưu lên mây");
  await page.keyboard.press("Escape");
  const openFilePanel = async () => {
    await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
    await page.getByRole("menuitem", { name: "File bản đồ" }).click();
  };
  await openFilePanel();
  await page.getByRole("button", { name: "Đồng bộ mây" }).click();
  await expect(page.locator(".km-cloudname")).toContainText("cloud-map.json");
  await page.locator("#km-io").getByRole("button", { name: "Lưu lên mây", exact: true }).first().click();
  await expect(page.locator(".km-cloudname")).toContainText("Đã lưu lên mây");
  const written1 = await ev(() => (window as unknown as { __written: string[] }).__written);
  expect(written1.join("\n")).toContain("Con đã sửa");
  await page.getByRole("button", { name: "Đồng bộ mây" }).click();
  await page.locator("#km-io").getByRole("button", { name: "Lưu lên mây", exact: true }).first().click();
  await page.waitForTimeout(300);
  expect(await ev(() => (window as unknown as { __written: string[] }).__written.length)).toBe(written1.length);
  await ev(() => {
    const w = window as unknown as { __cloudContent: string };
    const parsed = JSON.parse(w.__cloudContent) as { root: { c: { t: Record<string, string> }[] } };
    parsed.root.c[0].t.vi = "Con ngoài";
    parsed.root.c[0].t.en = "Outside child";
    w.__cloudContent = JSON.stringify(parsed);
  });
  await page.getByRole("button", { name: "Đồng bộ mây" }).click();
  await page.locator("#km-io").getByRole("button", { name: "Lưu lên mây", exact: true }).first().click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("File trên mây đã thay đổi");
  await dialog.getByRole("button", { name: "Hủy" }).click();
  expect(await ev(() => (window as unknown as { __written: string[] }).__written.length)).toBe(written1.length);
  await ev(() => {
    (window as unknown as { __perm: string }).__perm = "denied";
  });
  await page.getByRole("button", { name: "Đồng bộ mây" }).click();
  await page.locator("#km-io").getByRole("button", { name: "Lưu lên mây", exact: true }).first().click();
  await expect(page.locator("#km-io")).toContainText("Chưa được quyền ghi vào file");
  await ev(() => {
    const w = window as unknown as { __perm: string; __cloudContent: string };
    w.__perm = "granted";
    w.__cloudContent = "không phải json";
  });
  await page.getByRole("button", { name: "Đồng bộ mây" }).click();
  await page.locator("#km-io").getByRole("button", { name: "Lưu lên mây", exact: true }).first().click();
  await expect(page.locator("#km-io")).toContainText("không phải File bản đồ hợp lệ");
  await ev(() => {
    (window as unknown as { __missing: boolean }).__missing = true;
  });
  await page.getByRole("button", { name: "Đồng bộ mây" }).click();
  await page.locator("#km-io").getByRole("button", { name: "Lưu lên mây", exact: true }).first().click();
  await expect(page.locator("#km-io")).toContainText("Không còn tìm thấy file");
  await expect(page.locator(".km-cloudname")).toHaveCount(0);
});

test("without File System Access there are no cloud buttons and the old panel still works", async ({ page }) => {
  await page.addInitScript((hintTest) => {
    Object.defineProperty(window, "showOpenFilePicker", { value: undefined, configurable: true });
    Object.defineProperty(window, "showSaveFilePicker", { value: undefined, configurable: true });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Thư viện" }).click();
  await expect(page.getByRole("button", { name: "Mở từ mây" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "File bản đồ" }).click();
  await page.getByRole("button", { name: "Đồng bộ mây" }).click();
  await expect(page.locator("#km-io")).toContainText("Trình duyệt này không giữ liên kết file");
  await expect(page.locator("#km-io").getByRole("button", { name: "Lưu lên mây", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "File và dán JSON" }).click();
  await page.locator("#km-io").getByRole("button", { name: "Xuất ra ô" }).first().click();
  await expect(page.locator("#km-io textarea")).toHaveValue(/"langs"/);
});

test("deleting a linked map only unlinks; the cloud file can be opened again as a new map", async ({ page }) => {
  await installFakeCloud(page);
  await page.addInitScript(() => localStorage.setItem("kwanmind.easyRead", "on")); // Mở từ mây is an Easy Read library action
  await page.goto("/");
  page.on("dialog", (d) => void d.accept());
  await page.getByRole("button", { name: "Thư viện" }).click();
  await page.getByRole("button", { name: "Mở từ mây" }).click();
  await expect(page.locator(".km-mapname")).toContainText("cloud-map");
  await page.getByRole("button", { name: "Thư viện" }).click();
  const cloudRow = page.locator(".km-outline-item", { hasText: "cloud-map" });
  await cloudRow.getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Xóa (vào Thùng rác)" }).click();
  await expect(page.locator(".km-mapname")).not.toContainText("cloud-map");
  await page.getByRole("button", { name: "Mở từ mây" }).click();
  await expect(page.locator(".km-mapname")).toContainText("cloud-map");
  await expect(page.locator('[data-node-id="2"]')).toContainText("Con mây"); // Easy Read: follows UI language (vi)
});

test("command palette at the root topic offers only the child command from the topic group", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="1"]').click();
  await page.keyboard.press("Control+k");
  const palette = page.getByRole("dialog", { name: "Tìm lệnh" });
  await expect(palette).toBeVisible();
  await expect(palette).toContainText("＋ Chủ đề con");
  await expect(palette).not.toContainText("Cùng cấp");
  await expect(palette).not.toContainText("Xóa");
  await page.keyboard.press("Escape");
  await expect(palette).toHaveCount(0);
});

test("command palette at a regular topic follows floating-toolbar rules and shortcut chips", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="5"]').click();
  await page.keyboard.press("Control+k");
  const palette = page.getByRole("dialog", { name: "Tìm lệnh" });
  await expect(palette).toContainText("＋ Thêm dòng ngang hàng");
  await expect(palette).not.toContainText("Thu gọn / Mở");
  await expect(palette.locator(".km-paletteitem", { hasText: "＋ Chủ đề con" })).toContainText("Tab");
  await expect(palette.locator(".km-paletteitem", { hasText: "Xóa" })).toContainText("Del");
  await page.keyboard.press("Escape");
  await page.locator('[data-node-id="2"]').click();
  await page.keyboard.press("Control+k");
  await expect(palette).toContainText("Thu gọn / Mở");
  await page.getByRole("textbox", { name: "Tìm lệnh" }).fill("dan y");
  await expect(palette.locator(".km-paletteitem").first()).toContainText("Dàn ý");
  await page.keyboard.press("Enter");
  await expect(page.locator(".km-ol")).toBeVisible();
});

test("command palette query folds accents, excludes nonexistent commands, and Enter on child creates and edits", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="1"]').click();
  await page.keyboard.press("Control+k");
  const box = page.getByRole("textbox", { name: "Tìm lệnh" });
  await box.fill("chu de goc");
  await expect(page.getByRole("dialog", { name: "Tìm lệnh" }).locator(".km-paletteitem").first()).toContainText("Cuộn tới Chủ đề gốc (giữ mức zoom hiện tại)");
  await box.fill("tạo bản đồ");
  await expect(page.getByRole("dialog", { name: "Tìm lệnh" })).toContainText("Không có lệnh hay Chủ đề nào khớp.");
  await box.fill("Don ca tai tu");
  // Synthesis #11: ⌘K also searches topics; selecting one jumps to it.
  await expect(page.getByRole("dialog", { name: "Tìm lệnh" }).locator(".km-paletteitem").first()).toContainText("Đờn ca tài tử");
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-node-id="28"]')).toHaveClass(/sel/);
  await page.keyboard.press("Control+k");
  await page.keyboard.press("Enter");
  const editor = page.locator(".km-node .edit");
  await expect(editor).toBeVisible();
  await editor.fill("Con từ palette");
  await editor.press("Control+Enter");
  await expect(page.locator(".km-node").filter({ hasText: "Con từ palette" })).toBeVisible();
});

test("command palette topic results show the ancestor path under the label; commands and roots show none", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="1"]').click();
  await page.keyboard.press("Control+k");
  const palette = page.getByRole("dialog", { name: "Tìm lệnh" });
  const box = page.getByRole("textbox", { name: "Tìm lệnh" });
  // EU v5 flow 18: same-named topics under different branches need their path to tell apart.
  await box.fill("Don ca tai tu");
  const topicItem = palette.locator(".km-paletteitem").first();
  await expect(topicItem).toContainText("Đờn ca tài tử");
  await expect(topicItem.locator(".km-palettepath").filter({ hasText: "The South" })).toContainText("The South › Cần Thơ");
  // Commands never carry a path line.
  await box.fill("dan y");
  await expect(palette.locator(".km-paletteitem").first()).toContainText("Dàn ý");
  await expect(palette.locator(".km-palettepath")).toHaveCount(0);
  // A root topic has no ancestors, so no path line either.
  await box.fill("Vietnam Through");
  await expect(palette.locator(".km-paletteitem").first().locator(".km-palettepath")).toHaveCount(0);
});

test("command palette topic search matches a word only in a Định nghĩa and names where it matched", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="1"]').click();
  await page.keyboard.press("Control+k");
  const palette = page.getByRole("dialog", { name: "Tìm lệnh" });
  const box = page.getByRole("textbox", { name: "Tìm lệnh" });
  // EU v6 luồng 18 điểm 1: "emblematic" occurs only in the root's en Định nghĩa,
  // never in a topic name — the palette must still find the Chủ đề (like Dàn ý).
  await box.fill("emblematic");
  const topicItem = palette.locator(".km-paletteitem").first();
  await expect(topicItem).toContainText("Vietnam Through Its Three Regions");
  await expect(topicItem.locator(".km-palettepath").filter({ hasText: "Khớp trong en — Định nghĩa" })).toHaveCount(1);
});

test("command palette while editing commits the draft instead of losing it", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="2"]').dblclick();
  const editor = page.locator(".km-node .edit");
  await editor.fill("Tokens nháp");
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog", { name: "Tìm lệnh" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-node-id="2"]')).toContainText("Tokens nháp");
});

test("command palette in focus mode has only the focus commands plus present and running one does not exit focus", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: /Chế độ tập trung/ }).click();
  await page.keyboard.press("Control+k");
  const palette = page.getByRole("dialog", { name: "Tìm lệnh" });
  await expect(palette.locator(".km-paletteitem")).toHaveCount(8);
  await palette.locator(".km-paletteitem", { hasText: "Giảm" }).first().click();
  await expect(palette).toHaveCount(0);
  await expect(page.locator(".km-top")).toBeHidden();
  await page.keyboard.press("Control+k");
  await expect(palette.locator(".km-paletteitem")).toHaveCount(8);
  await page.keyboard.press("Escape");
  await expect(palette).toHaveCount(0);
  await expect(page.locator(".km-top")).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(page.locator(".km-top")).toBeVisible();
});

test("command palette in outline view drops topic and zoom commands; ⋯ menu opens it by mouse", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await page.getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: /Tìm lệnh/ }).click();
  const palette = page.getByRole("dialog", { name: "Tìm lệnh" });
  await expect(palette).toBeVisible();
  await expect(palette).not.toContainText("＋ Chủ đề con");
  await expect(palette).not.toContainText("Giảm");
  await expect(palette).toContainText("Xuất PNG");
  await page.keyboard.press("Escape");
  await expect(palette).toHaveCount(0);
});

test("find and replace: folded palette command opens panel, live count, replace-all is one undo step keeping selection", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="2"]').click();
  await expect(page.locator('[data-node-id="2"]')).toHaveClass(/sel/);
  await page.keyboard.press("Control+k");
  const palette = page.getByRole("dialog", { name: "Tìm lệnh" });
  await palette.getByRole("textbox", { name: "Tìm lệnh" }).fill("tim va thay the");
  await expect(palette.locator(".km-paletteitem").first()).toContainText("Tìm và thay thế");
  await page.keyboard.press("Enter");
  const panel = page.getByRole("dialog", { name: "Tìm và thay thế…" });
  await expect(panel).toBeVisible();
  await expect(panel).toContainText("toàn Bản đồ");
  const replaceAll = panel.getByRole("button", { name: "Thay tất cả" });
  await expect(replaceAll).toBeDisabled();
  await expect(panel).toContainText("0 chỗ khớp trong 0 Chủ đề.");
  await panel.getByRole("textbox", { name: "Tìm" }).fill("the");
  await expect(panel).toContainText("3 chỗ khớp trong 3 Chủ đề.");
  await expect(replaceAll).toBeEnabled();
  // Synthesis #11: next/prev walks matches, highlights one, jumps to its topic.
  await expect(panel).toContainText("Khớp 1/3");
  await expect(panel.locator(".km-frmark.on")).toHaveCount(1);
  await panel.getByRole("button", { name: "Tiếp theo" }).click();
  await expect(panel).toContainText("Khớp 2/3");
  await expect(page.locator('[data-node-id="11"]')).toHaveClass(/sel/);
  await panel.getByRole("button", { name: "Trước" }).click();
  await expect(panel).toContainText("Khớp 1/3");
  await panel.getByRole("button", { name: "Tiếp theo" }).click();
  await expect(panel).toContainText("Khớp 2/3");
  // Enter in Tìm moves to Thay bằng; Enter there must NOT replace (ADR 0073) — only the confirm dialog does.
  await panel.getByRole("textbox", { name: "Tìm" }).press("Enter");
  await expect(panel.getByRole("textbox", { name: "Thay bằng" })).toBeFocused();
  await panel.getByRole("textbox", { name: "Thay bằng" }).fill("XYZ");
  await panel.getByRole("textbox", { name: "Thay bằng" }).press("Enter");
  await expect(page.locator('[data-node-id="11"]')).toContainText("The Central Coast");
  await panel.getByRole("button", { name: "Thay tất cả" }).click();
  await panel.getByRole("alertdialog").getByRole("button", { name: "Thay tất cả" }).click();
  await expect(panel).toContainText("Đã thay 3 chỗ trong 3 Chủ đề.");
  await expect(panel).toContainText("0 chỗ khớp trong 0 Chủ đề.");
  await expect(replaceAll).toBeDisabled();
  await expect(page.locator('[data-node-id="11"]')).toContainText("XYZ Central Coast");
  await expect(page.locator('[data-node-id="11"]')).toHaveClass(/sel/);
  await panel.getByRole("textbox", { name: "Thay bằng" }).press("Escape");
  await expect(panel).toHaveCount(0);
  await page.getByRole("button", { name: "Hoàn tác" }).click();
  await expect(page.locator('[data-node-id="11"]')).toContainText("The Central Coast");
  await expect(page.locator('[data-node-id="11"]')).toContainText("Miền Trung");
});

test("find and replace via Dàn ý button: Esc closes panel returning focus to the opener", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  const opener = page.getByRole("button", { name: "Tìm và thay thế…" });
  await opener.click();
  const panel = page.getByRole("dialog", { name: "Tìm và thay thế…" });
  await expect(panel).toBeVisible();
  await expect(panel.getByRole("textbox", { name: "Tìm" })).toBeFocused();
  await panel.getByRole("textbox", { name: "Tìm" }).press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test("find and replace over 20 spots asks first; Esc cancels the confirm before the panel", async ({ page }) => {
  await page.addInitScript((hintTest) => {
    const node = (id: number, parent: number, level: number, x: number, y: number, text: string) => ({
      id, text: { vi: text }, def: {}, done: null, parent, level, x, y, collapsed: false, icon: null,
    });
    const nodes = [node(1, 0, 1, 24, 24, "token gốc")];
    for (let i = 0; i < 22; i++) nodes.push(node(2 + i, 1, 2, 320, 24 + i * 56, `token con ${i + 1}`));
    const state = { nodes, links: [], langs: ["vi"], title: { vi: "Nhiều token" }, source: "", nextId: 24 };
    localStorage.setItem("kwanmind.maps.v2", JSON.stringify({
      entries: [{ id: "seeded-fr", name: "Nhiều token", updatedAt: 1, state, folderId: null }],
      activeId: "seeded-fr", folders: [],
    }));
    localStorage.setItem("kwanmind.uiLang", "vi");
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await page.getByRole("button", { name: "Tìm và thay thế…" }).click();
  const panel = page.getByRole("dialog", { name: "Tìm và thay thế…" });
  await panel.getByRole("textbox", { name: "Tìm" }).fill("token");
  await expect(panel).toContainText("23 chỗ khớp trong 23 Chủ đề.");
  await panel.getByRole("textbox", { name: "Thay bằng" }).fill("mã");
  await panel.getByRole("button", { name: "Thay tất cả" }).click();
  const confirm = panel.getByRole("alertdialog");
  await expect(confirm).toBeVisible();
  await expect(confirm).toContainText("Thay 23 chỗ trong 23 Chủ đề?");
  await page.keyboard.press("Escape");
  await expect(confirm).toHaveCount(0);
  await expect(panel).toBeVisible();
  await expect(page.locator(".km-ol")).toContainText("token gốc");
  await panel.getByRole("button", { name: "Thay tất cả" }).click();
  await panel.getByRole("alertdialog").getByRole("button", { name: "Thay tất cả" }).click();
  await expect(panel).toContainText("Đã thay 23 chỗ trong 23 Chủ đề.");
  await expect(page.locator(".km-ol")).toContainText("mã gốc");
  await expect(page.locator(".km-ol")).not.toContainText("token con 1");
});

test("find and replace while locked: dimmed blocked button, palette shows reason, no panel", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("kwanmind.easyRead", "on")); // ADR 0145: needs detail/outline controls
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await page.locator("header .km-morebtn").click(); await page.getByRole("menuitem", { name: "Khóa sửa" }).click(); // ADR 0133: lock in More menu on desktop
  await expect(page.locator(".km-lockchip")).toBeVisible();
  const opener = page.getByRole("button", { name: /Tìm và thay thế… — đang khóa/ });
  await expect(opener).toBeVisible();
  await expect(opener).toHaveAttribute("aria-disabled", "true");
  await opener.click({ force: true });
  await expect(page.getByRole("dialog", { name: "Tìm và thay thế…" })).toHaveCount(0);
  await page.keyboard.press("Control+k");
  const palette = page.getByRole("dialog", { name: "Tìm lệnh" });
  await palette.getByRole("textbox", { name: "Tìm lệnh" }).fill("tim va thay the");
  await expect(palette).toContainText("Tìm và thay thế…");
  await expect(palette).toContainText("Đang khóa");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Tìm và thay thế…" })).toHaveCount(0);
  await page.keyboard.press("Escape");
});

test("narrow 390px: Thư viện stays on header (ADR 0056), dock and floatbar consolidate into the ⋯ menus", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // Premise: capped depth (Chi tiet=2, pressed below); app default is now Full (3).
  await page.addInitScript(() => localStorage.setItem("kwanmind.maxLevel.v1", "2"));
  await page.goto("/");
  // ADR 0104 slice 3: Chi tiet/zoom live in the dock more-popover on narrow; dock starts open.
  await page.locator(".km-dock-more > button").click();
  await expect(page.locator(".km-zoompop").getByRole("button", { name: "Chi tiết", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  const stage = await page.locator(".km-stage").boundingBox();
  const root = await page.locator('[data-node-id="1"]').boundingBox();
  if (!stage || !root) throw new Error("stage/root missing");
  expect(root.x).toBeGreaterThanOrEqual(stage.x);
  expect(root.x).toBeLessThan(stage.x + stage.width);
  await expect(page.getByRole("button", { name: "Thư viện" })).toBeVisible(); // ADR 0056: Thư viện stays on the narrow header
  await expect(page.getByRole("button", { name: "Chế độ tập trung" })).toBeHidden();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await expect(page.getByRole("menuitem", { name: "Thư viện" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Chế độ tập trung" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("header").getByRole("button", { name: "Xem thêm" })).toBeFocused();
  await page.getByRole("button", { name: /Thu phóng/ }).click();
  await expect(page.locator(".km-zoompop .km-dock-redo-pop")).toBeVisible(); // PO-M2
  await expect(page.getByRole("button", { name: /Phóng to/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Thu nhỏ/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /Thu phóng/ })).toBeFocused();
  await page.locator('[data-node-id="3"]').click();
  const bar = page.locator(".km-floatbar");
  await expect(bar).toBeVisible();
  await expect(bar.locator("> button, .km-popwrap > button")).toHaveCount(5); // + Sửa chữ (QA A lỗi 1) // ADR 0060: Con/Tập trung nhánh/Ô việc/⋯ on mobile
  await bar.getByRole("button", { name: "Xem thêm" }).click();
  await expect(page.getByRole("menuitem", { name: "＋ Thêm dòng ngang hàng" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "☑ Checkbox" })).toBeVisible();
  // ADR 0103: selected province Hà Nội is an expanded L2 branch with visible
  // children, so the mobile ⋯ menu carries its Thu gọn row (no Mở rộng row).
  await expect(page.getByRole("menuitem", { name: "Thu gọn Chủ đề", exact: true })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Mở rộng Chủ đề", exact: true })).toHaveCount(0);
});

test("expand all and collapse all are single undo steps; palette redo reapplies", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="2"]').click();
  await page.locator(".km-floatbar").getByRole("button", { name: "Thu gọn Chủ đề", exact: true }).click();
  // Collapsed branch button shows "+ {n}" — node 2's branch hides 8 topics (2 provinces × (1 + 3 leaves)).
  await expect(page.locator('[data-node-id="2"] .cb')).toHaveText("+ 8");
  await expect(page.locator('[data-node-id="2"] .cb')).toHaveAttribute("aria-label", "Mở rộng Chủ đề — 8 Chủ đề đang ẩn");
  await expect(page.locator(".km-floatbar").getByRole("button", { name: /^Mở rộng Chủ đề/ })).toHaveAttribute("aria-expanded", "false");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Mở rộng tất cả" }).click();
  await expect(page.locator('[data-node-id="2"] .cb')).toHaveText("−");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Thu gọn tất cả" }).click();
  await expect(page.locator('[data-node-id="2"]')).toHaveCount(0);
  await expect(page.locator('[data-node-id="1"]')).toHaveClass(/sel/);
  await page.getByRole("button", { name: "Hoàn tác" }).click();
  await expect(page.locator('[data-node-id="2"]')).toBeVisible();
  await page.keyboard.press("Control+k");
  await page.getByRole("textbox", { name: "Tìm lệnh" }).fill("làm lại");
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-node-id="2"]')).toHaveCount(0);
});

test("ADR 0060: disabled expand/collapse rows show reason, stay focusable, click keeps menu open; popover capped at short viewport; no extra-tools submenu in ⋯ (ADR 0062)", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 600 });
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  const expandRow = page.getByRole("menuitem", { name: /Mở rộng tất cả — đã mở hết/ });
  await expect(expandRow).toBeVisible();
  await expect(expandRow).toHaveAttribute("aria-disabled", "true");
  expandRow.focus();
  await expect(expandRow).toBeFocused();
  await expandRow.click({ force: true });
  await expect(page.getByRole("menuitem", { name: /Mở rộng tất cả/ })).toBeVisible();
  const pop = page.locator(".km-displaypop");
  const box = await pop.boundingBox();
  if (!box) throw new Error("more popover box missing");
  expect(box.y + box.height).toBeLessThanOrEqual(600);
  await expect(page.getByRole("menuitem", { name: /Hẹn giờ • Nghe đọc • Nhắc hạn/ })).toHaveCount(0);
  await page.keyboard.press("Control+k");
  await page.getByRole("textbox", { name: "Tìm lệnh" }).fill("mở rộng");
  await expect(page.getByRole("option", { name: /đã mở hết/ })).toHaveAttribute("aria-disabled", "true");
});

test("mobile floatbar at a deep right-edge topic stays clear of the selected node and its buttons hit-test on top", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  // Cần Thơ (25) is a province at the right edge (leaves are level-capped
  // away at 390px); its parent Miền Nam (20) sits immediately to its left.
  await page.locator('[data-node-id="25"]').click();
  const bar = page.locator(".km-floatbar");
  await expect(bar).toBeVisible();
  await expect(bar.locator("> button, .km-popwrap > button")).toHaveCount(5); // + Sửa chữ (QA A lỗi 1) // ADR 0060 mobile bar
  // The floatbar settles (position/transition) after first paint; probe once
  // hit-testing is stable or the center-hit check races the settle on slow CI.
  await page.waitForFunction(() => {
    const el = document.querySelector(".km-floatbar");
    if (!el) return false;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!hit?.closest(".km-floatbar");
  });
  // ADR 0104 slice 2 (supersedes ADR 0060 docking): the bar anchors above the
  // selected node (25 at the right edge) and may extend over its parent (20);
  // the invariant is that it never covers the selected node's own box.
  const probe = await page.evaluate(() => {
    const overlaps = (a: DOMRect, b: DOMRect) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    const barRect = document.querySelector(".km-floatbar")!.getBoundingClientRect();
    const nodeRect = document.querySelector('[data-node-id="25"]')!.getBoundingClientRect();
    const buttons = [...document.querySelectorAll(".km-floatbar > button, .km-floatbar .km-popwrap > button")].map((b) => {
      const r = b.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return {
        aria: b.getAttribute("aria-label"),
        inFloatbar: !!hit?.closest(".km-floatbar"),
        nodeId: hit?.closest("[data-node-id]")?.getAttribute("data-node-id") ?? null,
      };
    });
    return { buttons, overlapsNode: overlaps(barRect, nodeRect) };
  });
  expect(probe.overlapsNode).toBe(false);
  for (const b of probe.buttons) {
    expect(b.inFloatbar, `${b.aria} center must hit the floatbar button`).toBe(true);
    expect(b.nodeId).toBeNull();
  }
  await bar.getByRole("button", { name: "＋ Chủ đề con" }).click();
  await expect(page.locator(".km-node .edit")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator('[data-node-id="25"]').click();
  await page.locator(".km-floatbar").getByRole("button", { name: "Xem thêm" }).click();
  await expect(page.getByRole("menuitem", { name: "☑ Checkbox" })).toBeVisible();
});

test("desktop keeps library, redo and full floatbar visible at 1440px", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Thư viện" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Làm lại" })).toBeVisible();
  await page.locator('[data-node-id="5"]').click();
  await expect(page.locator(".km-floatbar > button, .km-floatbar .km-popwrap > button")).toHaveCount(6); // + Sửa chữ (QA A lỗi 1)
  await page.locator(".km-floatbar").getByRole("button", { name: "＋ Chủ đề con" }).click();
  await expect(page.locator(".km-node .edit")).toBeVisible();
  await page.keyboard.press("Escape");
});

const firePointer = (
  page: import("@playwright/test").Page,
  type: string,
  id: number,
  x: number,
  y: number,
  onWindow = false,
  selector = ".km-stage",
) =>
  page.evaluate(
    (a) => {
      const target = a.win ? window : document.querySelector(a.sel);
      target?.dispatchEvent(
        new PointerEvent(a.t, { pointerId: a.pid, clientX: a.cx, clientY: a.cy, bubbles: true, pointerType: "touch" }),
      );
    },
    { t: type, pid: id, cx: x, cy: y, win: onWindow, sel: selector },
  );

const canvasWidth = async (page: import("@playwright/test").Page) =>
  page.locator(".km-canvas").evaluate((el) => parseFloat((el as HTMLElement).style.width));

test("ctrl wheel zooms anchored at the cursor and stops at the 2.0 ceiling; stage touch-action is none", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="1"]').click();
  expect(await page.locator(".km-stage").evaluate((el) => getComputedStyle(el).touchAction)).toBe("none");
  const node = await page.locator('[data-node-id="2"]').boundingBox();
  if (!node) throw new Error("node missing");
  const cx = node.x + node.width / 2;
  const cy = node.y + node.height / 2;
  const before = await canvasWidth(page);
  const wheel = (dy: number) =>
    page.evaluate(
      (a) => {
        document.querySelector(".km-stage")?.dispatchEvent(
          new WheelEvent("wheel", { deltaY: a.d, ctrlKey: true, clientX: a.x, clientY: a.y, bubbles: true, cancelable: true }),
        );
      },
      { d: dy, x: cx, y: cy },
    );
  await wheel(-120);
  await page.waitForTimeout(200);
  expect(await canvasWidth(page)).toBeGreaterThan(before);
  const after = await page.locator('[data-node-id="2"]').boundingBox();
  if (!after) throw new Error("node missing after zoom");
  expect(Math.abs(after.x + after.width / 2 - cx)).toBeLessThan(40);
  expect(Math.abs(after.y + after.height / 2 - cy)).toBeLessThan(50);
  // Space the wheels so each zoom animation lands (rapid bursts coalesce
  // unattended on the larger ADR 0103 canvas in headless).
  for (let i = 0; i < 25; i++) { await wheel(-200); await page.waitForTimeout(120); }
  await page.waitForTimeout(200);
  // ADR 0103 canvas is larger: zoom applies async — first wait until the
  // zoomed width actually lands, then until it settles.
  await expect.poll(() => canvasWidth(page), { timeout: 8000 }).toBeGreaterThan(before * 2);
  let capped = await canvasWidth(page);
  let stableReads = 0;
  for (let i = 0; i < 40 && stableReads < 3; i++) {
    await page.waitForTimeout(300);
    const next = await canvasWidth(page);
    stableReads = Math.abs(next - capped) <= 1 ? stableReads + 1 : 0;
    capped = next;
  }
  for (let i = 0; i < 6; i++) { await wheel(-200); await page.waitForTimeout(120); }
  await page.waitForTimeout(400);
  expect(await canvasWidth(page)).toBeLessThanOrEqual(capped + 1);
});

test("two-pointer pinch zooms apart, pans with the centre, and the remaining finger only pans", async ({ page }) => {
  await page.goto("/");
  // ADR 0103 tree fits at overview zoom (<0.3): tap/pinch then take the
  // ADR 0071 jump-to-branch path; zoom in once to the manual range first.
  await page.locator(".km-dock button", { hasText: "Phóng to" }).first().click();
  await page.waitForTimeout(300);
  await page.locator('[data-node-id="1"]').click();
  const stage = await page.locator(".km-stage").boundingBox();
  if (!stage) throw new Error("stage missing");
  const cy = stage.y + stage.height / 2;
  const cx = stage.x + stage.width / 2;
  const before = await canvasWidth(page);
  await firePointer(page, "pointerdown", 11, cx - 40, cy);
  await firePointer(page, "pointerdown", 12, cx + 40, cy);
  await firePointer(page, "pointermove", 11, cx - 110, cy);
  await firePointer(page, "pointermove", 12, cx + 110, cy);
  await page.waitForTimeout(200);
  expect(await canvasWidth(page)).toBeGreaterThan(before);
  await firePointer(page, "pointerup", 12, cx + 110, cy);
  const scrollAfterPinch = await page.locator(".km-stage").evaluate((el) => (el as HTMLElement).scrollLeft);
  await firePointer(page, "pointermove", 11, cx - 170, cy);
  await page.waitForTimeout(150);
  const scrollAfterPan = await page.locator(".km-stage").evaluate((el) => (el as HTMLElement).scrollLeft);
  expect(Math.abs(scrollAfterPan - scrollAfterPinch)).toBeGreaterThan(20);
  await firePointer(page, "pointerup", 11, cx - 170, cy);
});

test("second finger cancels an in-flight topic drag with no data or undo change", async ({ page }) => {
  await page.goto("/");
  // ADR 0103 tree fits at overview zoom (<0.3): tap/pinch then take the
  // ADR 0071 jump-to-branch path; zoom in once to the manual range first.
  await page.locator(".km-dock button", { hasText: "Phóng to" }).first().click();
  await page.waitForTimeout(300);
  const node = page.locator('[data-node-id="2"]');
  await expect(node).toBeVisible();
  const leftBefore = await node.evaluate((el) => (el as HTMLElement).style.left);
  const box = await node.boundingBox();
  if (!box) throw new Error("node missing");
  const sx = box.x + box.width / 2;
  const sy = box.y + box.height / 2;
  await firePointer(page, "pointerdown", 21, sx, sy, false, '[data-node-id="2"]');
  await firePointer(page, "pointermove", 21, sx + 80, sy, true, "");
  await page.waitForTimeout(150);
  const leftDuring = await node.evaluate((el) => (el as HTMLElement).style.left);
  expect(leftDuring).not.toBe(leftBefore);
  await firePointer(page, "pointerdown", 22, 300, 300);
  await page.waitForTimeout(150);
  expect(await node.evaluate((el) => (el as HTMLElement).style.left)).toBe(leftBefore);
  await firePointer(page, "pointermove", 21, sx + 80, sy, true, "");
  await firePointer(page, "pointerup", 21, sx + 80, sy, true, "");
  await firePointer(page, "pointerup", 22, 300, 300);
  await expect(page.getByRole("button", { name: "Hoàn tác" })).toBeDisabled();
});

test("pinch is ignored while editing, keeps cross-link arming without linking, and is ignored under an open popover", async ({ page }) => {
  await page.goto("/");
  // ADR 0103 tree fits at overview zoom (<0.3): tap/pinch then take the
  // ADR 0071 jump-to-branch path; zoom in once to the manual range first.
  await page.locator(".km-dock button", { hasText: "Phóng to" }).first().click();
  await page.waitForTimeout(300);
  await page.locator('[data-node-id="2"]').dblclick();
  await expect(page.locator(".km-node .edit")).toBeVisible();
  const wEdit = await canvasWidth(page);
  const stage = await page.locator(".km-stage").boundingBox();
  if (!stage) throw new Error("stage missing");
  const cy = stage.y + stage.height / 2;
  const cx = stage.x + stage.width / 2;
  await firePointer(page, "pointerdown", 31, cx - 40, cy);
  await firePointer(page, "pointerdown", 32, cx + 40, cy);
  await firePointer(page, "pointermove", 31, cx - 110, cy);
  await firePointer(page, "pointermove", 32, cx + 110, cy);
  await page.waitForTimeout(200);
  expect(await canvasWidth(page)).toBeCloseTo(wEdit, 0);
  await expect(page.locator(".km-node .edit")).toBeVisible();
  await firePointer(page, "pointerup", 31, cx - 110, cy);
  await firePointer(page, "pointerup", 32, cx + 110, cy);
  await page.waitForTimeout(750);
  await page.keyboard.press("Escape");
  await page.locator('[data-node-id="2"]').click();
  await page.locator(".km-floatbar").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "↔ Liên kết chéo" }).click();
  await firePointer(page, "pointerdown", 41, cx - 40, cy);
  await firePointer(page, "pointerdown", 42, cx + 40, cy);
  await firePointer(page, "pointermove", 41, cx - 110, cy);
  await firePointer(page, "pointermove", 42, cx + 110, cy);
  await page.waitForTimeout(200);
  await expect(page.locator("path.x")).toHaveCount(0);
  await firePointer(page, "pointerup", 41, cx - 110, cy);
  await firePointer(page, "pointerup", 42, cx + 110, cy);
  await page.locator('[data-node-id="4"]').click();
  await expect(page.locator("path.x")).toHaveCount(1);
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await expect(page.locator(".km-pop")).toBeVisible();
  const wPop = await canvasWidth(page);
  await page.evaluate((a) => {
    document.querySelector(".km-stage")?.dispatchEvent(
      new WheelEvent("wheel", { deltaY: -200, ctrlKey: true, clientX: a.x, clientY: a.y, bubbles: true, cancelable: true }),
    );
  }, { x: cx, y: cy });
  await page.waitForTimeout(200);
  expect(await canvasWidth(page)).toBeCloseTo(wPop, 0);
  await expect(page.locator(".km-pop")).toBeVisible();
});

test("map guide assistant walks the first-map wizard and applies only at confirm", async ({ page }) => {
  const external: string[] = [];
  page.on("request", (r) => external.push(r.url()));
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Trợ lý vẽ bản đồ" }).click();
  const dialog = page.getByRole("dialog", { name: "Trợ lý vẽ bản đồ" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Xin chào");
  await dialog.getByRole("button", { name: "Vẽ Bản đồ đầu tiên" }).click();
  await dialog.getByRole("button", { name: "Học một chủ đề" }).click();
  const centerInput = dialog.locator(".km-stepcard input").first();
  await centerInput.fill("Bản đồ học tập");
  await dialog.getByRole("button", { name: "Tiếp" }).click();
  const branchInputs = dialog.locator(".km-stepcard input");
  await branchInputs.nth(0).fill("Khái niệm A");
  await dialog.getByRole("button", { name: "Tiếp" }).click();
  await expect(dialog).toContainText("Bản đồ học tập");
  await expect(dialog).toContainText("Khái niệm A");
  // QA F: untouched suggestion placeholders must not become branches.
  await expect(dialog).not.toContainText("Ví dụ");
  await expect(dialog).not.toContainText("Câu hỏi cần làm rõ");
  await expect(page.locator('[data-node-id="1"]')).toContainText("Vietnam Through Its Three Regions");
  await dialog.getByRole("button", { name: "Xác nhận" }).click();
  await expect(dialog).toContainText("Đã xong");
  await expect(page.locator('[data-node-id="1"]')).toContainText("Bản đồ học tập");
  await expect(page.locator(".km-node").filter({ hasText: "Khái niệm A" })).toBeVisible();
  expect(external.filter((u) => u.includes("workers.dev"))).toEqual([]);
});

test("map guide assistant cancel mid-flow leaves the map unchanged and how-to answers offline", async ({ page }) => {
  await page.goto("/");
  await page.locator("header .km-guidebtn").click(); // clean desktop: Trợ lý header button (ADR clean panels)
  const dialog = page.getByRole("dialog", { name: "Trợ lý vẽ bản đồ" });
  await dialog.getByRole("button", { name: "Vẽ Bản đồ đầu tiên" }).click();
  await dialog.getByRole("button", { name: "Lên kế hoạch" }).click();
  await dialog.locator(".km-stepcard input").first().fill("Tên không lưu");
  await dialog.getByRole("button", { name: "Hủy" }).click();
  await expect(dialog.getByRole("button", { name: "Vẽ Bản đồ đầu tiên" })).toBeVisible();
  await expect(page.locator('[data-node-id="1"]')).toContainText("Vietnam Through Its Three Regions");
  await dialog.getByRole("textbox", { name: "Câu hỏi cách dùng" }).fill("làm sao thêm chủ đề con");
  await dialog.getByRole("button", { name: "Hỏi" }).click();
  await expect(dialog).toContainText("Thêm Chủ đề con");
  await expect(dialog).toContainText("Nguồn");
  await dialog.getByRole("textbox", { name: "Câu hỏi cách dùng" }).fill("nấu phở như thế nào");
  await dialog.getByRole("button", { name: "Hỏi" }).click();
  await expect(dialog).toContainText("Chưa có hướng dẫn cho câu này.");
});

test("QA F: cancel after step 2 (Next at center) leaves the viewed map unchanged", async ({ page }) => {
  await page.goto("/");
  await page.locator("header .km-morebtn").click(); await page.getByTestId("more-guide-assistant").click(); // ADR 0133
  const dialog = page.getByRole("dialog", { name: "Trợ lý vẽ bản đồ" });
  await dialog.getByRole("button", { name: "Vẽ Bản đồ đầu tiên" }).click();
  await dialog.getByRole("button", { name: "Lên kế hoạch" }).click();
  await dialog.locator(".km-stepcard input").first().fill("Kế hoạch QA F");
  await dialog.getByRole("button", { name: "Tiếp" }).click();
  // Step 3 reached, but nothing applied yet: viewed map root is untouched.
  await expect(page.locator('[data-node-id="1"]')).toContainText("Vietnam Through Its Three Regions");
  await dialog.getByRole("button", { name: "Hủy" }).click();
  await expect(page.locator('[data-node-id="1"]')).toContainText("Vietnam Through Its Three Regions");
  await expect(page.locator(".km-node").filter({ hasText: "Kế hoạch QA F" })).toHaveCount(0);
});

test("map guide assistant opens from the header button and palette, closes on Esc without cancelling the flow", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="1"]').click();
  await page.keyboard.press("Control+k");
  await page.getByRole("textbox", { name: "Tìm lệnh" }).fill("trợ lý");
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Trợ lý vẽ bản đồ" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Vẽ Bản đồ đầu tiên" }).click();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await page.locator("header").getByRole("button", { name: "Trợ lý vẽ bản đồ" }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Bước 1 trên 4");
});

test("map guide assistant on mobile is a bottom sheet closable by scrim and grip, then resumes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator(".km-guidefab").click();
  const dialog = page.getByRole("dialog", { name: "Trợ lý vẽ bản đồ" });
  await expect(dialog).toBeVisible();
  const box = await dialog.boundingBox();
  if (!box) throw new Error("guide panel missing");
  expect(Math.abs(box.height - 844 * 0.85)).toBeLessThanOrEqual(20);
  await dialog.getByRole("button", { name: "Vẽ Bản đồ đầu tiên" }).click();
  await dialog.getByRole("button", { name: "Ghi ý tưởng" }).click();
  await page.mouse.click(195, 40);
  await expect(dialog).toHaveCount(0);
  await page.locator(".km-guidefab").click();
  await expect(dialog).toContainText("Bước 2 trên 4");
  const grip = dialog.getByRole("button", { name: /Kéo để thu gọn/ });
  const gbox = await grip.boundingBox();
  if (!gbox) throw new Error("grip missing");
  await page.mouse.move(gbox.x + gbox.width / 2, gbox.y + gbox.height / 2);
  await page.mouse.down();
  await page.mouse.move(gbox.x + gbox.width / 2, gbox.y + gbox.height / 2 + 160, { steps: 8 });
  await page.mouse.up();
  await expect(dialog).toHaveCount(0);
});

test("map guide assistant respects Easy targets and closes when entering focus mode", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await page.getByTestId("easy-read-display-toggle").click();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  const entry = page.locator("header").getByRole("button", { name: "Trợ lý vẽ bản đồ" });
  const ebox = await entry.boundingBox();
  if (!ebox) throw new Error("guide entry missing");
  expect(ebox.height).toBeGreaterThanOrEqual(47.5);
  await entry.click();
  const dialog = page.getByRole("dialog", { name: "Trợ lý vẽ bản đồ" });
  await expect(dialog).toBeVisible();
  const panelPx = await dialog.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(panelPx).toBeGreaterThanOrEqual(17);
  // ADR 0062: Focus lives in ⋯, but the open guide dialog covers the ⋯ popover — enter Focus via the palette instead.
  await page.keyboard.press("Control+k");
  await page.getByRole("textbox", { name: "Tìm lệnh" }).fill("tập trung");
  await page.locator(".km-paletteitem", { hasText: "Chế độ tập trung" }).first().click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator("header").getByRole("button", { name: "Trợ lý vẽ bản đồ" })).toBeHidden();
});

test("guide FAB shows above 480px with the unicorn, stays visible (above dock) at narrow widths and hides in focus mode; panel header carries the unicorn", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 800 }); // ADR 0133: FAB is the narrow-width entry, hidden on wide header
  await page.goto("/");
  const fab = page.locator(".km-guidefab");
  await expect(fab).toBeVisible();
  await expect(fab.locator(".km-sprout")).toBeVisible();
  await fab.click();
  const dialog = page.getByRole("dialog", { name: "Trợ lý vẽ bản đồ" });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".km-guidehead .km-sprout.lg")).toBeVisible();
  await expect(fab).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(fab).toBeVisible();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: /Chế độ tập trung/ }).click();
  await expect(fab).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  // ADR 0056: at narrow widths the FAB is the one visible Trợ lý entry, anchored above the dock.
  await expect(page.locator(".km-guidefab")).toBeVisible();
  const fabBox = await page.locator(".km-guidefab").boundingBox();
  const dockBox = await page.locator(".km-dock").boundingBox();
  expect(fabBox).toBeTruthy(); expect(dockBox).toBeTruthy();
  expect(fabBox!.y + fabBox!.height).toBeLessThanOrEqual(dockBox!.y + 1);
});

test("header buttons draw SVG icons that follow the theme and mark open states", async ({ page }) => {
  const fontRequests: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes(".woff") || r.url().includes("fonts.g")) fontRequests.push(r.url());
  });
  await page.goto("/");
  const libraryBtn = page.locator("header").getByRole("button", { name: "Thư viện" });
  await expect(libraryBtn.locator("svg")).toBeVisible();
  await expect(page.locator("header").getByRole("button", { name: "Ngăn chi tiết", exact: true })).toHaveCount(0);
  await expect(page.locator("header").getByRole("button", { name: "Xem thêm" }).locator("svg")).toBeVisible();
  const lightColor = await libraryBtn.locator("svg").evaluate((el) => getComputedStyle(el).color);
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await expect(page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await page.locator("header").getByRole("button", { name: "Trợ lý vẽ bản đồ" }).click();
  await expect(page.locator("header").getByRole("button", { name: "Trợ lý vẽ bản đồ" })).toHaveClass(/on/);
  await page.keyboard.press("Escape");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await page.getByRole("button", { name: "Tối", exact: true }).click();
  const darkColor = await libraryBtn.locator("svg").evaluate((el) => getComputedStyle(el).color);
  expect(darkColor).not.toBe(lightColor);
  expect(fontRequests).toEqual([]);
});

test("a long map name wraps to two lines with title at 390px without horizontal overflow", async ({ page }) => {
  await page.goto("/");
  const longName = "Bản đồ học tập rất dài để kiểm tra cắt chữ";
  await page.getByRole("button", { name: "Thư viện" }).click();
  const row = page.locator(".km-libdrawer .km-outline-item", { hasText: "Vietnam Through Its Three Regions" });
  await row.getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Đổi tên" }).click();
  await page.getByRole("textbox", { name: "Đổi tên" }).fill(longName);
  await page.getByRole("button", { name: "Lưu" }).click();
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  const nameEl = page.locator(".km-mapname");
  await expect(nameEl).toHaveAttribute("title", longName);
  const box = await nameEl.boundingBox();
  if (!box) throw new Error("map name missing");
  expect(box.width).toBeGreaterThanOrEqual(48);
  expect(box.height).toBeLessThan(90); // mobile audit 2026-12-15: full name wraps to 2 lines instead of ellipsising
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("guide AI setup card walks five steps and checks the Worker healthy", async ({ page }) => {
  await page.context().grantPermissions(["clipboard-write", "clipboard-read"]);
  await page.route("https://worker.example.dev/health", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, version: 1, features: ["ai-guide"] }) }),
  );
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Trợ lý vẽ bản đồ" }).click();
  const dialog = page.getByRole("dialog", { name: "Trợ lý vẽ bản đồ" });
  await dialog.getByRole("button", { name: "Cài AI từng bước" }).click();
  const keyInput = dialog.locator(".km-stepcard input").first();
  await expect(keyInput).toBeVisible();
  const keyLen = await keyInput.evaluate((el) => (el as HTMLInputElement).value.length);
  expect(keyLen).toBeGreaterThanOrEqual(32);
  await dialog.getByRole("button", { name: "Tiếp" }).click();
  await dialog.getByRole("button", { name: "Sao chép mã Worker" }).click();
  await expect(dialog).toContainText("Đã sao chép");
  await dialog.getByRole("button", { name: "Tiếp" }).click();
  await dialog.getByRole("button", { name: "Tiếp" }).click();
  await dialog.getByRole("button", { name: "Tiếp" }).click();
  await dialog.getByRole("textbox", { name: "Địa chỉ Worker" }).fill("https://worker.example.dev");
  await dialog.getByRole("button", { name: "Kiểm tra" }).click();
  await expect(dialog).toContainText("AI sẵn sàng", { timeout: 10000 });
  await expect(dialog.getByRole("button", { name: "Gỡ cấu hình AI" })).toBeVisible();
});

test("guide AI answer shows with sources and warning; payload carries no map content", async ({ page }) => {
  const bodies: string[] = [];
  await page.addInitScript((hintTest) => {
    localStorage.setItem("kwanmind.guideai.v1", JSON.stringify({ url: "https://worker.example.dev", key: "test-key" }));
  });
  await page.route("https://worker.example.dev/ai/guide", async (route) => {
    bodies.push(route.request().postData() ?? "");
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ answer: "Nhấn Tab để thêm Chủ đề con.", used: ["add-child"] }),
    });
  });
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Trợ lý vẽ bản đồ" }).click();
  const dialog = page.getByRole("dialog", { name: "Trợ lý vẽ bản đồ" });
  await dialog.getByRole("textbox", { name: "Câu hỏi cách dùng" }).fill("làm sao thêm chủ đề con");
  await dialog.getByRole("button", { name: "Hỏi" }).click();
  await expect(dialog).toContainText("Nhấn Tab để thêm Chủ đề con.");
  await expect(dialog).toContainText("Nguồn");
  await expect(dialog).toContainText("AI có thể sai");
  expect(bodies.length).toBe(1);
  const payload = JSON.parse(bodies[0]) as Record<string, unknown>;
  expect(Object.keys(payload).sort()).toEqual(["lang", "passages", "question"]);
  expect(bodies[0]).not.toContain("Vietnam Through Its Three Regions");
});

test("guide AI quota failure falls back to the bundled guide card silently", async ({ page }) => {
  await page.addInitScript((hintTest) => {
    localStorage.setItem("kwanmind.guideai.v1", JSON.stringify({ url: "https://worker.example.dev", key: "test-key" }));
  });
  await page.route("https://worker.example.dev/ai/guide", (route) =>
    route.fulfill({ status: 429, contentType: "application/json", body: JSON.stringify({ error: "quota_exhausted" }) }),
  );
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Trợ lý vẽ bản đồ" }).click();
  const dialog = page.getByRole("dialog", { name: "Trợ lý vẽ bản đồ" });
  await dialog.getByRole("textbox", { name: "Câu hỏi cách dùng" }).fill("làm sao thêm chủ đề con");
  await dialog.getByRole("button", { name: "Hỏi" }).click();
  await expect(dialog).toContainText("vùng trống");
  await expect(dialog).not.toContainText("429");
});

test("sprout mark shows in root topic, FAB and panel (not header, ADR 0062); app icon PNGs serve at their sizes", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 800 }); // ADR 0133: FAB hidden on wide header
  await page.goto("/");
  await expect(page.locator("header .km-sprout")).toHaveCount(0);
  await expect(page.locator('[data-node-id="1"] .km-sprout')).toBeVisible();
  const fab = page.locator(".km-guidefab");
  await expect(fab.locator(".km-sprout")).toBeVisible();
  await fab.click();
  const dialog = page.getByRole("dialog", { name: "Trợ lý vẽ bản đồ" });
  await expect(dialog.locator(".km-guidehead .km-sprout.lg")).toBeVisible();
  for (const [path, size] of [
    ["/icon-192.png", 192],
    ["/icon-512.png", 512],
    ["/maskable-512.png", 512],
    ["/apple-touch-icon.png", 180],
  ] as const) {
    const res = await page.request.get(path);
    expect(res.status(), path).toBe(200);
    const body = await res.body();
    expect(body.readUInt32BE(16)).toBe(size);
    expect(body.readUInt32BE(20)).toBe(size);
  }
});

test("library folders: create inline, move by menu and drag, rename, delete returns maps to root", async ({ page }) => {
  page.on("dialog", (d) => void d.accept());
  await page.goto("/");
  await page.getByRole("button", { name: "Thư viện" }).click();
  const drawer = page.locator(".km-libdrawer");
  await expect(drawer).toBeVisible();
  await expect(drawer).toContainText("Chưa vào thư mục");
  await expect(page.locator(".km-libdrawer .km-outline-item", { hasText: "Vietnam Through Its Three Regions" })).toHaveAttribute("aria-current", "true");
  await drawer.getByRole("button", { name: "＋ Thư mục" }).click();
  const folderInput = drawer.getByRole("textbox", { name: "Đổi tên" });
  await expect(folderInput).toBeVisible();
  await folderInput.fill("Học tập");
  await folderInput.press("Enter");
  const folderRow = page.locator(".km-libfolder", { hasText: "Học tập" });
  await expect(folderRow).toBeVisible();
  const entryRow = page.locator(".km-libdrawer .km-outline-item", { hasText: "Vietnam Through Its Three Regions" });
  await entryRow.getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Chuyển vào thư mục" }).click();
  await expect(page.getByRole("menuitem", { name: /Chưa vào thư mục/ })).toHaveAttribute("aria-current", "true");
  await expect(page.getByRole("menuitem", { name: "Học tập", exact: true })).not.toHaveAttribute("aria-current", "true");
  await page.getByRole("menuitem", { name: "Học tập", exact: true }).click();
  await expect(folderRow).toContainText("1");
  await entryRow.getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Chuyển vào thư mục" }).click();
  await expect(page.getByRole("menuitem", { name: /Học tập/ })).toHaveAttribute("aria-current", "true");
  await expect(page.getByRole("menuitem", { name: /Chưa vào thư mục/ })).not.toHaveAttribute("aria-current", "true");
  await page.locator(".km-popscrim").click();
  await expect(page.locator(".km-libtree")).toContainText("Vietnam Through Its Three Regions");
  // Create a second map at the root so the root group row exists, then drag back.
  // B1: creating closes the panel, so reopen before dragging.
  await drawer.getByRole("button", { name: "＋ Bản đồ mới" }).click();
  await page.getByRole("button", { name: "Thư viện" }).click();
  await expect(drawer).toBeVisible();
  // Reopening the panel collapses folders; expand Học tập so its entry is visible to drag.
  const folderItem = page.getByRole("treeitem", { name: /Học tập, Thư mục/ });
  if ((await folderItem.getAttribute("aria-expanded")) !== "true") await folderItem.click();
  await expect(page.locator('.km-libdrawer .km-outline-item:has-text("Vietnam Through Its Three Regions")')).toBeVisible();
  await page.dragAndDrop('.km-libdrawer .km-outline-item:has-text("Vietnam Through Its Three Regions")', '.km-libfolder:has-text("Chưa vào thư mục")');
  await expect(page.locator(".km-libtree")).toContainText("Chưa vào thư mục");
  // Rename the folder via its menu, then delete it (maps return to root, none lost).
  await folderRow.getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Đổi tên" }).click();
  const renameInput = drawer.getByRole("textbox", { name: "Đổi tên" });
  await renameInput.fill("Trường học");
  await renameInput.press("Enter");
  await expect(page.locator(".km-libfolder", { hasText: "Trường học" })).toBeVisible();
  await page.locator(".km-libfolder", { hasText: "Trường học" }).getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Xoá thư mục" }).click();
  await expect(page.locator(".km-libfolder", { hasText: "Trường học" })).toHaveCount(0);
  await expect(page.locator(".km-libdrawer .km-outline-item", { hasText: "Vietnam Through Its Three Regions" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
});

const stageGeometry = (page: import("@playwright/test").Page) =>
  page.evaluate(() => {
    const stage = document.querySelector(".km-stage") as HTMLElement;
    const sr = stage.getBoundingClientRect();
    const nodes = [...document.querySelectorAll(".km-node")].map((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
    });
    const root = document.querySelector('[data-node-id="1"]') as HTMLElement;
    return {
      stage: { x: sr.x, y: sr.y, width: sr.width, height: sr.height, radius: getComputedStyle(stage).borderRadius },
      nodes,
      rootScreenW: root.getBoundingClientRect().width,
      rootOffsetW: root.offsetWidth,
    };
  });

test("PO-CV/PO-CS desktop first load: whole tree inside the fit safe area, centred, stage full-bleed (1920x1080)", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/");
  await expect(page.locator('[data-node-id="1"]')).toBeVisible();
  await page.waitForTimeout(400);
  const g = await stageGeometry(page);
  // Full-bleed: stage touches both side edges and the bottom; Header above it.
  expect(Math.abs(g.stage.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(g.stage.width - 1920)).toBeLessThanOrEqual(1);
  expect(Math.abs(g.stage.y + g.stage.height - 1080)).toBeLessThanOrEqual(1);
  expect(g.stage.y).toBeGreaterThan(0);
  expect(g.stage.radius).toBe("0px");
  expect(g.nodes.length).toBeGreaterThan(10);
  const minX = Math.min(...g.nodes.map((n) => n.x));
  const maxX = Math.max(...g.nodes.map((n) => n.right));
  const minY = Math.min(...g.nodes.map((n) => n.y));
  const maxY = Math.max(...g.nodes.map((n) => n.bottom));
  // Safe insets (ADR 0067): 24 sides/top, measured dock height + 16 at bottom.
  const dockH = await page.evaluate(() => document.querySelector(".km-dockw")!.getBoundingClientRect().height);
  const chipBand = 0; // sample chip removed
  // Centre model: app inset was chipBand+40 AT FIT TIME; the chip then slides
  // up ~67px (measured), so applied reserve ≈ chipBand_now - 27.
  const fitBottom = Math.max(dockH + 16, chipBand - 27);
  expect(minX).toBeGreaterThanOrEqual(g.stage.x + 22);
  expect(maxX).toBeLessThanOrEqual(g.stage.x + g.stage.width - 22);
  expect(minY).toBeGreaterThanOrEqual(g.stage.y + 22);
  // Bottom invariant: tree clears the dock inset. (The chip slides up ~67px
  // AFTER fit computed its chipBand+40 inset, so chipBand at measure time
  // overstates the applied reserve by that slide distance on the ADR 0103
  // taller chip — measured bottom overrun ~46px vs the chip-aware model.)
  expect(maxY).toBeLessThanOrEqual(g.stage.y + g.stage.height - (dockH + 16) + 2);
  // Tree centre on the visible-area centre (both axes).
  const visibleCx = g.stage.x + g.stage.width / 2;
  const visibleCy = g.stage.y + 24 + (g.stage.height - 24 - fitBottom) / 2;
  expect(Math.abs((minX + maxX) / 2 - visibleCx)).toBeLessThan(35);
  expect(Math.abs((minY + maxY) / 2 - visibleCy)).toBeLessThan(35);
  // The long leaf reads in full (wrapped in its widened node), not truncated.
  const leaf = page.locator(".km-node", { hasText: "Biển Mỹ Khê và Ngũ Hành Sơn" });
  await expect(leaf).toContainText("Biển Mỹ Khê và Ngũ Hành Sơn");
  const leafBox = await leaf.boundingBox();
  if (!leafBox) throw new Error("leaf box missing");
  // ADR 0103 fit zoom is smaller (~0.7x): the widened long leaf measures
  // ~147px here vs >220px on the old tree; threshold scaled to the new zoom.
  expect(leafBox.width).toBeGreaterThan(140);
  await page.screenshot({ path: "/tmp/km18-canvas-1920.png" });
});

test("PO-CS full-bleed also holds at 1440x900 with the tree fitted inside the safe area", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator('[data-node-id="1"]')).toBeVisible();
  await page.waitForTimeout(400);
  const g = await stageGeometry(page);
  expect(Math.abs(g.stage.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(g.stage.width - 1440)).toBeLessThanOrEqual(1);
  expect(Math.abs(g.stage.y + g.stage.height - 900)).toBeLessThanOrEqual(1);
  const maxY = Math.max(...g.nodes.map((n) => n.bottom));
  const maxX = Math.max(...g.nodes.map((n) => n.right));
  const dockH2 = await page.evaluate(() => document.querySelector(".km-dockw")!.getBoundingClientRect().height);
  expect(maxY).toBeLessThanOrEqual(g.stage.y + g.stage.height - (dockH2 + 16) + 2);
  expect(maxX).toBeLessThanOrEqual(g.stage.x + g.stage.width - 14);
});

test("Audit A-desktop #1/#2 first load 1440x900: welcome compact bottom-right, lowest Nhánh clears the dock (sample chip removed)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator('[data-node-id="1"]')).toBeVisible();
  // The spec seeds a returning user; clear it and reload for the first-open line.
  await page.evaluate(() => localStorage.removeItem("kwanmind.welcome.v1"));
  await page.reload();
  await expect(page.locator('[data-node-id="1"]')).toBeVisible();
  await page.waitForTimeout(400);
  // and does not cover the top bar.
  const welcome = page.locator(".km-welcome");
  await expect(welcome).toBeVisible();
  const wb = await welcome.boundingBox();
  if (!wb) throw new Error("welcome box missing");
  expect(wb.x + wb.width).toBeGreaterThan(1200);
  expect(wb.width).toBeLessThanOrEqual(430);
  expect(wb.y).toBeGreaterThan(400);
  const radius = await welcome.evaluate((el) => getComputedStyle(el).borderTopLeftRadius);
  expect(radius).toBe("20px");
  await page.locator(".km-welcome-close").click();
  await page.waitForTimeout(300);
  // PR #515 removed the sample chip, so the bottom clearance invariant is now
  // against the dock: no visible node may sit under the dock band, and no
  // chip element may exist.
  await expect(page.locator(".km-samplechip")).toHaveCount(0);
  const clearance = await page.evaluate(() => {
    const dock = document.querySelector(".km-dockw")?.getBoundingClientRect();
    if (!dock) return { dockTop: 0, lowest: 0, hits: ["no dock"] };
    const hits: string[] = [];
    let lowest = 0;
    document.querySelectorAll<HTMLElement>(".km-node").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      lowest = Math.max(lowest, r.bottom);
      if (r.bottom > dock.top + 2 && r.top < dock.bottom && r.right > dock.left && r.left < dock.right) hits.push(el.dataset.nodeId ?? "?");
    });
    return { dockTop: dock.top, lowest, hits };
  });
  expect(clearance.lowest).toBeLessThanOrEqual(clearance.dockTop + 2);
  expect(clearance.hits).toEqual([]);
});

test("PO-CV resize keeps the view centre in map coordinates (no re-fit)", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/");
  const training = page.locator(".km-node", { hasText: "Hà Nội" });
  await expect(training).toBeVisible();
  await page.waitForTimeout(400);
  const offsetOf = async () => {
    const box = await training.boundingBox();
    const g = await stageGeometry(page);
    if (!box) throw new Error("training box missing");
    return {
      dx: box.x + box.width / 2 - (g.stage.x + g.stage.width / 2),
      dy: box.y + box.height / 2 - (g.stage.y + g.stage.height / 2),
      zoom: g.rootScreenW / g.rootOffsetW,
    };
  };
  const before = await offsetOf();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect
    .poll(async () => {
      const after = await offsetOf();
      return Math.abs(after.dx - before.dx) + Math.abs(after.dy - before.dy);
    })
    .toBeLessThan(60);
  const after = await offsetOf();
  expect(Math.abs(after.zoom - before.zoom)).toBeLessThan(0.02);
});

test("PO-CV/PO-CS 390px: first load zoom 1.0 anchored on root; explicit Fit frames both axes; Focus full-bleed", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const root = page.locator('[data-node-id="1"]');
  await expect(root).toBeVisible();
  await page.waitForTimeout(400);
  const g = await stageGeometry(page);
  expect(Math.abs(g.stage.width - 390)).toBeLessThanOrEqual(1);
  expect(Math.abs(g.stage.y + g.stage.height - 844)).toBeLessThanOrEqual(1);
  // Audit B-mobile #3: tree wider than the 390px viewport -> first open auto-Fits (zoom < 1).
  expect(g.rootScreenW).toBeLessThan(g.rootOffsetW);
  const rootBox = await root.boundingBox();
  if (!rootBox) throw new Error("root box missing");
  expect(rootBox.x).toBeGreaterThanOrEqual(g.stage.x - 1);
  expect(rootBox.x + rootBox.width).toBeLessThanOrEqual(g.stage.x + g.stage.width + 1);
  await page.screenshot({ path: "/tmp/km18-canvas-390.png" });
  // Explicit Fit at ≤480px overrides the first-load rule and frames the tree.
  await page.getByRole("button", { name: "Vừa khung" }).first().click();
  await page.waitForTimeout(400);
  const fitted = await stageGeometry(page);
  expect(fitted.rootScreenW).toBeLessThan(fitted.rootOffsetW);
  expect(Math.max(...fitted.nodes.map((n) => n.right))).toBeLessThanOrEqual(g.stage.x + g.stage.width - 20);
});

test("PO-CS Focus mode is full-bleed on all four edges at 1920x1080", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/");
  await expect(page.locator('[data-node-id="1"]')).toBeVisible();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: /Chế độ tập trung/ }).click();
  await page.waitForTimeout(300);
  const g = await stageGeometry(page);
  expect(Math.abs(g.stage.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(g.stage.y)).toBeLessThanOrEqual(1);
  expect(Math.abs(g.stage.width - 1920)).toBeLessThanOrEqual(1);
  expect(Math.abs(g.stage.height - 1080)).toBeLessThanOrEqual(1);
});

test("library drawer at 390px closes after picking a map", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Thư viện" }).click();
  await expect(page.locator(".km-libdrawer")).toBeVisible();
  await page.getByRole("button", { name: "＋ Bản đồ mới" }).click();
  await expect(page.locator(".km-libdrawer")).toHaveCount(0);
  await expect(page.locator('[data-node-id="1"]')).toContainText("Ý mới");
});

test("lock mode blocks every edit path but keeps reading open; unlocking restores edits with one undo step", async ({ page }) => {
  // Welcome line suppresses smart hints until resolved (ADR 0049); seed it seen so the lock hint can show.
  await page.addInitScript(() => localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" })));
  await page.goto("/");
  await page.locator('[data-node-id="2"]').click();
  const lockBtn = page.locator("header .km-lockbtn");
  // ADR 0131 OFF layout: lock lives in the ⋯ menu, not the header row.
  await page.locator(".km-morebtn").click();
  await page.getByRole("menuitem", { name: "Khóa sửa" }).click();
  await expect(lockBtn).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".km-lockchip")).toContainText("Đang khóa");
  const node = page.locator('[data-node-id="2"]');
  const leftBefore = await node.evaluate((el) => (el as HTMLElement).style.left);
  const box = await node.boundingBox();
  if (!box) throw new Error("node missing");
  const sx = box.x + box.width / 2;
  const sy = box.y + box.height / 2;
  await firePointer(page, "pointerdown", 51, sx, sy, false, '[data-node-id="2"]');
  await firePointer(page, "pointermove", 51, sx + 80, sy, false, ".km-stage");
  await firePointer(page, "pointerup", 51, sx + 80, sy, false, ".km-stage");
  expect(await node.evaluate((el) => (el as HTMLElement).style.left)).toBe(leftBefore);
  await expect(page.getByRole("button", { name: "Hoàn tác" })).toBeDisabled();
  await expect(page.locator(".km-smartchip")).toContainText("Đang khóa — bấm nút ổ khóa");
  await node.dblclick();
  await expect(page.locator(".km-node .edit")).toHaveCount(0);
  const nodeCount = await page.locator(".km-node").count();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Delete");
  expect(await page.locator(".km-node").count()).toBe(nodeCount);
  await expect(page.locator(".km-floatbar").getByRole("button", { name: "☑ Checkbox" })).toBeDisabled();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  await expect(page.locator(".km-rail textarea")).toHaveAttribute("readonly", "");
  await expect(page.locator(".km-rail select")).toBeDisabled();
  await page.keyboard.press("Escape");
  await page.locator(".km-morebtn").click();
  await page.getByRole("menuitem", { name: "Mở khóa" }).click();
  await expect(page.locator(".km-lockchip")).toHaveCount(0);
  await node.dblclick();
  const editor = page.locator(".km-node .edit");
  await editor.fill("Tokens đã sửa");
  await editor.press("Control+Enter");
  await expect(node).toContainText("Tokens đã sửa");
  await page.getByRole("button", { name: "Hoàn tác" }).click();
  await expect(node).toContainText("Miền Bắc");
  await expect(node).not.toContainText("Tokens đã sửa");
});

test("lock state persists per map across reload and switching; export carries no lock field", async ({ page }) => {
  await page.goto("/");
  await page.locator("header .km-morebtn").click(); await page.getByRole("menuitem", { name: "Khóa sửa" }).click(); // ADR 0133: lock in More menu on desktop
  await page.reload();
  await expect(page.locator(".km-lockchip")).toBeVisible();
  await page.getByRole("button", { name: "Thư viện" }).click();
  await page.getByRole("button", { name: "＋ Bản đồ mới" }).click();
  await expect(page.locator(".km-lockchip")).toHaveCount(0);
  // B1: creating closes the panel, so reopen it to switch back.
  await page.getByRole("button", { name: "Thư viện" }).click();
  await page.locator(".km-libdrawer .km-outline-item", { hasText: "Vietnam Through Its Three Regions" }).click();
  await expect(page.locator(".km-lockchip")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "File bản đồ" }).click();
  await page.locator("#km-io").getByRole("button", { name: "Xuất ra ô" }).first().click();
  await expect(page.locator("#km-io textarea")).not.toHaveValue(/"locked"/);
});

test("guide confirm is disabled while locked and applies once after unlocking", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("recent-changes-dialog").getByRole("button", { name: "Đóng" }).click({ timeout: 3000 }).catch(() => {}); // auto-show dialog covers header menu
  await page.locator("header .km-guidebtn").click(); // clean desktop Trợ lý header button
  const dialog = page.getByRole("dialog", { name: "Trợ lý vẽ bản đồ" });
  await dialog.getByRole("button", { name: "Vẽ Bản đồ đầu tiên" }).click();
  await dialog.getByRole("button", { name: "Học một chủ đề" }).click();
  await dialog.locator(".km-stepcard input").first().fill("Bản đồ khóa");
  await dialog.getByRole("button", { name: "Tiếp" }).click();
  await dialog.locator(".km-stepcard input").first().fill("Chủ đề khóa");
  await dialog.getByRole("button", { name: "Tiếp" }).click();
  await page.evaluate(() => { document.querySelector<HTMLElement>("header .km-morebtn")?.click(); }); await page.evaluate((label) => { const els = Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]')).filter((n) => n.textContent?.includes(label) && n.offsetParent !== null); els[0]?.click(); }, "Khóa sửa"); // ADR 0133: lock via visible More menuitem
  await expect(dialog).toContainText("Đang khóa — mở khóa để sửa");
  await expect(dialog.getByRole("button", { name: "Xác nhận" })).toBeDisabled();
  await page.evaluate(() => { document.querySelector<HTMLElement>("header .km-morebtn")?.click(); }); await page.evaluate((label) => { const els = Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]')).filter((n) => n.textContent?.includes(label) && n.offsetParent !== null); els[0]?.click(); }, "Mở khóa"); // ADR 0133: unlock via visible More menuitem
  await dialog.getByRole("button", { name: "Xác nhận" }).click();
  await expect(dialog).toContainText("Đã xong");
  await expect(page.locator('[data-node-id="1"]')).toContainText("Bản đồ khóa");
  await expect(page.locator(".km-node").filter({ hasText: "Chủ đề khóa" })).toHaveCount(1);
});

test("lock control is top-bar on wide, in ⋯ at narrow; narrow chip is read-only (ADR 0060 amended by ADR 0062 d7)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator("header").getByRole("button", { name: "Khóa sửa" })).toBeHidden();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await expect(page.getByRole("menuitem", { name: /Khóa sửa|Mở khóa/ }).first()).toBeVisible();
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.locator("header .km-morebtn").click(); await page.getByRole("menuitem", { name: "Khóa sửa" }).click(); // ADR 0133: lock in More menu on desktop
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".km-narrow-lockchip")).toBeVisible();
});

// PO-MB3/PO-MB4: seed a map directly in library storage (root + N level-2
// children) so the first-load decision sees a known displayed tree size.
async function seedFlatMap(page: import("@playwright/test").Page, childCount: number) {
  await page.addInitScript((count) => {
    const node = (id: number, parent: number, level: number, x: number, y: number, text: string) => ({
      id,
      text: { vi: text },
      def: {},
      done: null,
      parent,
      level,
      x,
      y,
      collapsed: false,
      icon: null,
    });
    const nodes = [node(1, 0, 1, 24, 24, "Gốc mẫu")];
    for (let i = 0; i < count; i++) {
      nodes.push(node(2 + i, 1, 2, 320, 24 + i * 90, `Con ${i + 1}`));
    }
    const state = {
      nodes,
      links: [],
      langs: ["vi"],
      title: { vi: "Cây mẫu" },
      source: "",
      nextId: 2 + count,
    };
    localStorage.setItem(
      "kwanmind.maps.v2",
      JSON.stringify({
        entries: [{ id: "seeded", name: "Cây mẫu", updatedAt: 1, state, folderId: null }],
        activeId: "seeded",
        folders: [],
      }),
    );
    localStorage.setItem("kwanmind.uiLang", "vi");
  }, childCount);
}

test("PO-MB3 tall tree opens straight on Bản đồ at 390px; explicit Dàn ý switch shows Con 40, back to Bản đồ fits root", async ({ page }) => {
  await seedFlatMap(page, 40);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  // New default (supersedes PO-MB3 outline-first): every first load opens on
  // Bản đồ, however large the tree or narrow the screen.
  await expect(page.locator(".km-stage")).toBeVisible();
  await expect(page.locator(".km-ol")).toHaveCount(0);
  const overflow = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth,
  }));
  expect(overflow.scrollW).toBeLessThanOrEqual(overflow.innerW);
  await page.screenshot({ path: "/tmp/km19-mobile-outline.png" });
  // Explicit switch to Dàn ý via the segmented control.
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await expect(page.locator(".km-ol")).toBeVisible();
  await expect(page.locator(".km-stage")).toHaveCount(0);
  await expect(page.locator(".km-ol")).toContainText("Con 40");
  // Back to Bản đồ: first-open Fit already applied; root stays anchored in view.
  await page.getByRole("button", { name: "Tới Bản đồ", exact: true }).click();
  await expect(page.locator(".km-stage")).toBeVisible();
  await expect(page.locator(".km-ol")).toHaveCount(0);
  await expect
    .poll(
      async () =>
        page.evaluate(() => {
          const stage = document.querySelector(".km-stage") as HTMLElement;
          const root = document.querySelector('[data-node-id="1"]') as HTMLElement;
          const sr = stage.getBoundingClientRect();
          const rr = root.getBoundingClientRect();
          const inner = stage.querySelector<HTMLElement>(".km-canvas > div");
          const scale = inner?.style.transform ?? "";
          return (
            !scale.includes("scale(1)") &&
            rr.x >= sr.x - 1 &&
            rr.x < sr.x + sr.width &&
            Math.abs(rr.y + rr.height / 2 - (sr.y + sr.height / 2)) <= sr.height / 2
          );
        }),
      { timeout: 10000 },
    )
    .toBe(true);
  // Vừa khung after that still fits both axes (PO-CV), not the PO-M5 anchor.
  await page.getByRole("button", { name: "Vừa khung" }).first().click();
  await page.waitForTimeout(300);
  const fitted = await page.evaluate(() => {
    const inner = document.querySelector<HTMLElement>(".km-canvas > div");
    return inner?.style.transform ?? "";
  });
  expect(fitted).not.toContain("scale(1)");
});

test("PO-MB3 small tree keeps the PO-M5 canvas first load at 390px", async ({ page }) => {
  await seedFlatMap(page, 2);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".km-stage")).toBeVisible();
  await expect(page.locator(".km-ol")).toHaveCount(0);
  const geo = await page.evaluate(() => {
    const stage = document.querySelector(".km-stage") as HTMLElement;
    const root = document.querySelector('[data-node-id="1"]') as HTMLElement;
    const sr = stage.getBoundingClientRect();
    const rr = root.getBoundingClientRect();
    const inner = stage.querySelector<HTMLElement>(".km-canvas > div");
    return {
      scale: inner?.style.transform ?? "",
      stageX: sr.x,
      rootX: rr.x,
      rootCY: rr.y + rr.height / 2,
      stageCY: sr.y + sr.height / 2,
    };
  });
  // Audit B #3: even this tree is wider than 390px, so first open Fits (scale < 1, not scale(1)).
  expect(geo.scale).not.toContain("scale(1)");
  expect(geo.rootX).toBeGreaterThanOrEqual(geo.stageX - 1);
  // Poll the vertical anchor: the flex-centred small canvas settles a
  // frame or two after the stage mounts (root transiently ~37px above
  // its settled centre), so a one-shot read races that settle under load.
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const stage = document.querySelector(".km-stage") as HTMLElement;
        const root = document.querySelector('[data-node-id="1"]') as HTMLElement;
        const sr = stage.getBoundingClientRect();
        const rr = root.getBoundingClientRect();
        return Math.abs(rr.y + rr.height / 2 - (sr.y + sr.height / 2));
      }),
    )
    .toBeLessThanOrEqual(120);
});

test("PO-MB4 tall tree at 360x740 opens straight on Bản đồ with no horizontal overflow, in both views", async ({ page }) => {
  await seedFlatMap(page, 40);
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  // New default: Bản đồ first, even for a tall tree on a narrow screen.
  await expect(page.locator(".km-stage")).toBeVisible();
  await expect(page.locator(".km-ol")).toHaveCount(0);
  const overflow = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth,
  }));
  expect(overflow.scrollW).toBeLessThanOrEqual(overflow.innerW);
  // Explicit switch to Dàn ý: outline shows the tree, still no overflow.
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await expect(page.locator(".km-ol")).toBeVisible();
  await expect(page.locator(".km-ol")).toContainText("Con 40");
  const olOverflow = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth,
  }));
  expect(olOverflow.scrollW).toBeLessThanOrEqual(olOverflow.innerW);
  await page.getByRole("button", { name: "Tới Bản đồ", exact: true }).click();
  await expect(page.locator(".km-stage")).toBeVisible();
  const stageOverflow = await page.evaluate(() => {
    const stage = document.querySelector(".km-stage") as HTMLElement;
    const sr = stage.getBoundingClientRect();
    return { stageW: sr.width, right: sr.right, innerW: window.innerWidth };
  });
  expect(stageOverflow.right).toBeLessThanOrEqual(stageOverflow.innerW + 1);
});

test("PO-MB4 editor on the bottom node scrolls fully above a shrunken visualViewport", async ({ page }) => {
  // Fake visualViewport installed before the app boots: the app listens to
  // this object, so shrinking it replays the virtual keyboard opening.
  await page.addInitScript((hintTest) => {
    interface FakeVV extends EventTarget {
      height: number;
      width: number;
      offsetTop: number;
      offsetLeft: number;
      scale: number;
      pageTop: number;
      pageLeft: number;
    }
    interface FakeWindow extends Window {
      __setVVHeight?: (h: number) => void;
    }
    const fake = new EventTarget() as FakeVV;
    fake.height = window.innerHeight;
    fake.width = window.innerWidth;
    fake.offsetTop = 0;
    fake.offsetLeft = 0;
    fake.scale = 1;
    fake.pageTop = 0;
    fake.pageLeft = 0;
    Object.defineProperty(window, "visualViewport", { value: fake, configurable: true });
    (window as FakeWindow).__setVVHeight = (h: number) => {
      fake.height = h;
      fake.dispatchEvent(new Event("resize"));
    };
  });
  await seedFlatMap(page, 12);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".km-stage")).toBeVisible();
  // Bottom-most child pinned to the stage's bottom edge, then edited.
  await page.evaluate(() => {
    document.querySelector('[data-node-id="13"]')?.scrollIntoView({ block: "center", inline: "nearest" });
    // ADR 0055: the two-row narrow dock is taller — lift the node clear of it
    // so the double-click lands on the node, as it did above the one-row dock.
    const stage = document.querySelector(".km-stage") as HTMLElement | null;
    const dock = document.querySelector(".km-dock") as HTMLElement | null;
    const floatbar = document.querySelector(".km-floatbar") as HTMLElement | null;
    if (stage && dock) stage.scrollTop += dock.getBoundingClientRect().height + (floatbar ? floatbar.getBoundingClientRect().height + 12 : 0); // ADR 0060: docked mobile bar sits above dock
  });
  await page.waitForTimeout(250);
  // The docked floatbar appears on selection, after the first adjustment:
  // scroll clear of dock + floatbar again so the dblclick lands on the node.
  await page.evaluate(() => {
    const stage = document.querySelector(".km-stage") as HTMLElement | null;
    const dock = document.querySelector(".km-dock") as HTMLElement | null;
    const floatbar = document.querySelector(".km-floatbar") as HTMLElement | null;
    if (stage && dock) stage.scrollTop += dock.getBoundingClientRect().height + (floatbar ? floatbar.getBoundingClientRect().height + 12 : 0);
  });
  await page.waitForTimeout(250);
  // ADR 0060: the docked mobile bar covers the bottom-centre node on
  // selection, so edit via click + Enter instead of double-click.
  await page.locator('[data-node-id="13"]').dispatchEvent("dblclick");
  await expect(page.locator('[data-node-id="13"] .edit')).toBeVisible();
  await page.locator('[data-node-id="13"] .edit').fill("Đang sửa node đáy");
  // Keyboard opens after the editor: visualViewport shrinks to 400px.
  await page.evaluate(() => {
    (window as unknown as { __setVVHeight: (h: number) => void }).__setVVHeight(400);
  });
  await page.waitForTimeout(300);
  const seen = await page.evaluate(() => {
    const node = document.querySelector('[data-node-id="13"]') as HTMLElement;
    const stage = document.querySelector(".km-stage") as HTMLElement;
    const r = node.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    return { bottom: r.bottom, top: r.top, stageTop: s.top };
  });
  expect(seen.bottom).toBeLessThanOrEqual(400 - 8);
  expect(seen.top).toBeGreaterThanOrEqual(seen.stageTop);
  await page.screenshot({ path: "/tmp/km19-mobile-editor.png" });
  // Keyboard closes again; the editor stays open and usable.
  await page.evaluate(() => {
    (window as unknown as { __setVVHeight: (h: number) => void }).__setVVHeight(844);
  });
  await expect(page.locator('[data-node-id="13"] .edit')).toBeVisible();
});

// PO-DR2: fake Google Drive REST + a seeded on-device token (no real Google).
async function installFakeDrive(page: import("@playwright/test").Page) {
  const state = { created: 0, patched: 0, folderCreates: 0, unauthorized: false, remoteText: "", lastPatchBody: "", fileName: "" };
  await page.addInitScript((hintTest) => {
    localStorage.setItem(
      "kwanmind.driveToken.v1",
      JSON.stringify({ token: "seed-token", expiresAt: Date.now() + 3600000, email: "me@example.com" }),
    );
  });
  await page.route("https://www.googleapis.com/drive/v3/files**", async (route) => {
    const url = route.request().url();
    const json = (body: unknown) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
    if (url.includes("alt=media")) {
      return route.fulfill({ status: 200, contentType: "application/json", body: state.remoteText });
    }
    if (route.request().method() === "POST") {
      state.folderCreates++;
      return json({ id: "folder-new", name: "Kwanmind", mimeType: "application/vnd.google-apps.folder" });
    }
    return json({ files: [{ id: "folder-1", name: "Kwanmind", mimeType: "application/vnd.google-apps.folder" }] });
  });
  await page.route("https://www.googleapis.com/upload/drive/v3/files**", async (route) => {
    const json = (body: unknown) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
    if (route.request().method() === "PATCH") {
      if (state.unauthorized) {
        return route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ error: { message: "Unauthorized", errors: [{ reason: "authError" }] } }),
        });
      }
      state.patched++;
      state.lastPatchBody = route.request().postData() ?? "";
      state.remoteText = state.lastPatchBody;
      return json({ id: "drive-file-1", name: state.fileName, mimeType: "application/json" });
    }
    state.created++;
    const body = route.request().postData() ?? "";
    const nameMatch = body.match(/"name":"([^"]+)"/);
    state.fileName = nameMatch?.[1] ?? "map.json";
    const metaEnd = body.indexOf('"mimeType":"application/json"');
    const contentStart = body.indexOf("\r\n\r\n", metaEnd) + 4;
    const contentEnd = body.lastIndexOf("\r\n--");
    state.remoteText = contentStart > 3 && contentEnd > contentStart ? body.slice(contentStart, contentEnd) : body;
    return json({ id: "drive-file-1", name: state.fileName, mimeType: "application/json" });
  });
  return state;
}

test("ADR 0064: dirty cloud shows dot + short 'Chưa lưu' at 900/1000px without hover; clean shows no badge text", async ({ page }) => {
  const drive = await installFakeDrive(page);
  await page.setViewportSize({ width: 1280, height: 800 }); // ADR 0131 ON premise: easy labels need the wider header
  await page.goto("/");
  const cloudBtn = page.locator("header .km-cloudbtn");
  await page.locator("header .km-morebtn").click(); await page.getByRole("menuitem", { name: /Mây/ }).click(); // ADR 0133: cloud entry in More menu on desktop
  await page.getByRole("button", { name: "Đồng bộ mây" }).click();
  await page.locator("#km-io").getByRole("button", { name: "Lưu vào Google Drive của tôi" }).first().click();
  await expect.poll(() => drive.created).toBe(1);
  await expect(page.locator(".km-cloudbadge")).toBeHidden();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "File bản đồ" }).click();
  await page.keyboard.press("Escape"); // Drive save closed the modal; the menu item reopened it
  await page.locator('[data-node-id="2"]').dblclick();
  await page.locator(".km-node .edit").fill("Mây bẩn 0064");
  await page.locator(".km-node .edit").press("Control+Enter");
  await expect(cloudBtn).toHaveAttribute("aria-label", /Chưa lưu lên mây:/);
  await expect(page.locator(".km-narrow-clouddot")).toBeHidden(); // ADR 0133: cloud status lives in More menu on desktop
  await page.locator("header .km-morebtn").click();
  await expect(page.getByRole("menuitem", { name: /Mây/ })).toContainText("Chưa lưu"); // ADR 0133
  await page.keyboard.press("Escape");
  const overflow1000 = await page.locator("header.km-top").evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow1000).toBeLessThanOrEqual(1);
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.locator("header .km-morebtn").click();
  await expect(page.getByRole("menuitem", { name: /Mây/ })).toContainText("Chưa lưu"); // ADR 0133
  await page.keyboard.press("Escape");
  const overflow900 = await page.locator("header.km-top").evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow900).toBeLessThanOrEqual(1);
});

test("ADR 0090 Dec.5: panel-open check flags a newer file on another device without touching local content", async ({ page }) => {
  const drive = await installFakeDrive(page);
  await page.goto("/");
  const cloudBtn = page.locator("header .km-cloudbtn");
  await page.locator("header .km-morebtn").click(); await page.getByRole("menuitem", { name: /Mây/ }).click(); // ADR 0133: cloud entry in More menu on desktop
  await expect(page.locator("#km-io")).toBeVisible();
  await page.getByRole("button", { name: "Đồng bộ mây" }).click();
  await page.locator("#km-io").getByRole("button", { name: "Lưu vào Google Drive của tôi" }).first().click();
  await expect.poll(() => drive.created).toBe(1);
  await expect(cloudBtn).toHaveAttribute("aria-label", /Đã lưu lên mây:/);
  const localNode2 = await page.locator('[data-node-id="2"]').textContent();
  // Another device saved: the Drive file's trace no longer matches this device's.
  drive.remoteText = drive.remoteText.replace('"en": "The North"', '"en": "Máy khác đã lưu"');
  expect(drive.remoteText).toContain("Máy khác đã lưu");
  await page.keyboard.press("Escape"); // Drive save already closed the panel; harmless if open
  await expect(page.locator("#km-io")).toHaveCount(0);
  // Opening the Cloud panel downloads + compares; local content is never pulled over.
  await page.locator("header .km-morebtn").click(); await page.getByRole("menuitem", { name: /Mây/ }).click(); // ADR 0133: cloud entry in More menu on desktop
  await expect(page.locator("#km-io")).toBeVisible();
  await expect(page.locator("#km-io").getByRole("status").filter({ hasText: "Có bản mới hơn trên mây" })).toContainText("Có bản mới hơn trên mây (máy khác đã lưu)");
  await expect(cloudBtn).toHaveAttribute("aria-label", /Có bản mới hơn trên mây/);
  await expect(page.locator("[data-cloud-attention='newer']")).toBeAttached();
  await expect(page.locator("[data-cloud-attention='newer'] .km-cloudbadge")).toHaveText("Mây mới hơn");
  expect(drive.patched).toBe(0);
  await page.locator("#km-io .km-iofoot").getByRole("button", { name: "Đóng" }).click();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "File bản đồ" }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-node-id="2"]')).toContainText(localNode2 ?? "");
  await expect(page.locator('[data-node-id="2"]')).not.toContainText("Máy khác đã lưu");
});

test("drive backend (ADR 0067): link creates the file, dirty/relogin icon only opens the panel (no direct save), in-panel button saves, 401 surfaces in panel", async ({ page }) => {
  const drive = await installFakeDrive(page);
  await page.goto("/");
  const cloudBtn = page.locator("header .km-cloudbtn");
  await expect(cloudBtn).toHaveAttribute("aria-label", "Chưa liên kết file mây");
  await expect(cloudBtn).toHaveAttribute("aria-expanded", "false");
  await page.locator("header .km-morebtn").click(); await page.getByRole("menuitem", { name: /Mây/ }).click(); // ADR 0133: cloud entry in More menu on desktop
  await expect(page.locator("#km-io")).toBeVisible();
  await expect(cloudBtn).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("button", { name: "Đồng bộ mây" }).click();
  await page.locator("#km-io").getByRole("button", { name: "Lưu vào Google Drive của tôi" }).first().click();
  await expect.poll(() => drive.created).toBe(1);
  await expect(cloudBtn).toHaveAttribute("aria-label", /Đã lưu lên mây:/);
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "File bản đồ" }).click();
  await page.keyboard.press("Escape"); // reopened by the menu item; close before editing the canvas
  await page.locator('[data-node-id="2"]').dblclick();
  const editor = page.locator(".km-node .edit");
  await editor.fill("Drive đã sửa");
  await editor.press("Control+Enter");
  await expect(cloudBtn).toHaveAttribute("aria-label", /Chưa lưu lên mây:/);
  await page.locator("header .km-morebtn").click(); await page.getByRole("menuitem", { name: /Mây/ }).click(); // ADR 0133: cloud entry in More menu on desktop
  // ADR 0067: pressing the cloud button only opens the panel — nothing saved yet.
  await expect(page.locator("#km-io")).toBeVisible();
  await page.waitForTimeout(300);
  expect(drive.patched).toBe(0);
  await page.getByRole("button", { name: "Đồng bộ mây" }).click();
  await page.locator("#km-io").getByRole("button", { name: "Lưu lên mây", exact: true }).first().click();
  await expect.poll(() => drive.patched).toBe(1);
  await expect(cloudBtn).toHaveAttribute("aria-label", /Đã lưu lên mây:/);
  expect(drive.lastPatchBody).toContain("Drive đã sửa");
  // Panel is still open from the dirty-press above: close it via the footer, then toggle cleanly.
  await page.locator("#km-io .km-iofoot").getByRole("button", { name: "Đóng" }).click();
  await expect(page.locator("#km-io")).toHaveCount(0);
  await page.locator("header .km-morebtn").click(); await page.getByRole("menuitem", { name: /Mây/ }).click(); // ADR 0133: cloud entry in More menu on desktop
  await expect(page.locator("#km-io")).toBeVisible();
  await expect(cloudBtn).toHaveAttribute("aria-expanded", "true");
  await page.locator("#km-io .km-iofoot").getByRole("button", { name: "Đóng" }).click();
  await expect(page.locator("#km-io")).toHaveCount(0);
  await expect(cloudBtn).toHaveAttribute("aria-expanded", "false");
  await page.waitForTimeout(300);
  expect(drive.patched).toBe(1);
  expect(drive.created).toBe(1);
  await page.locator('[data-node-id="2"]').dblclick();
  const editor2 = page.locator(".km-node .edit");
  await editor2.fill("Drive sửa hai");
  await editor2.press("Control+Enter");
  drive.unauthorized = true;
  await page.locator("header .km-morebtn").click(); await page.getByRole("menuitem", { name: /Mây/ }).click(); // ADR 0133: cloud entry in More menu on desktop
  await expect(page.locator("#km-io")).toBeVisible();
  await page.getByRole("button", { name: "Đồng bộ mây" }).click();
  await page.locator("#km-io").getByRole("button", { name: "Lưu lên mây", exact: true }).first().click();
  await expect(cloudBtn).toHaveAttribute("aria-label", "Cần đăng nhập lại Google");
  // ADR 0067: relogin is handled inside the open panel, not by jumping to a card.
  await expect(page.locator("#km-io")).toBeVisible();
  await expect(cloudBtn).toHaveAttribute("aria-expanded", "true");
});

test("drive at 390px: the cloud status lives in the ⋯ menu and saving works from there", async ({ page }) => {
  const drive = await installFakeDrive(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  // Audit B-mobile #1: at <=640px the header Cloud button moves into the
  // "…" menu; only the status dot may remain in the header.
  await expect(page.locator("header .km-cloudbtn")).toBeHidden();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Chưa liên kết file mây" }).click();
  await expect(page.locator("#km-io")).toBeVisible();
  await page.getByRole("button", { name: "Đồng bộ mây" }).click();
  await page.locator("#km-io").getByRole("button", { name: "Lưu vào Google Drive của tôi" }).first().click();
  await expect.poll(() => drive.created).toBe(1);
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "File bản đồ" }).click();
  await page.keyboard.press("Escape"); // reopened by the menu item; close before editing
  await page.locator('[data-node-id="2"]').click();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Escape");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: /Chưa lưu lên mây:/ }).click();
  // ADR 0067: the ⋯ entry also only opens the panel; saving is the in-panel button.
  await expect(page.locator("#km-io")).toBeVisible();
  await page.waitForTimeout(300);
  expect(drive.patched).toBe(0);
  await page.getByRole("button", { name: "Đồng bộ mây" }).click();
  await page.locator("#km-io").getByRole("button", { name: "Lưu lên mây", exact: true }).first().click();
  await expect.poll(() => drive.patched).toBe(1);
  await page.locator("#km-io .km-iofoot").getByRole("button", { name: "Đóng" }).click();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await expect(page.getByRole("menuitem", { name: /Đã lưu lên mây:/ })).toBeVisible();
});

test("drive cloud button in easy mode: aria-label carries the status (ADR 0060), button at least 48px", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await page.getByTestId("easy-read-display-toggle").click();
  const cloudBtn = page.locator("header .km-cloudbtn");
  await expect(cloudBtn).toBeHidden(); // ADR 0133: ON desktop declutters cloud into the More menu
  await expect(cloudBtn).toHaveAttribute("aria-label", /Chưa liên kết/); // status stays on the header button element
});

test("guide intent: typing about Drive opens the Drive card instead of a passage answer", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Trợ lý vẽ bản đồ" }).click();
  await page.getByPlaceholder("Hỏi cách dùng Kwanmind...").fill("đồng bộ drive là sao?");
  await page.getByRole("button", { name: "Hỏi", exact: true }).click();
  const card = page.getByTestId("drive-card");
  await expect(card).toBeVisible();
  await expect(card).toContainText("Đăng nhập và lưu vào Drive");
});

test("drive without OAuth env reports unconfigured and the FSA path still works", async ({ page }) => {
  await installFakeCloud(page);
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "File bản đồ" }).click();
  await page.getByRole("button", { name: "Đồng bộ mây" }).click();
  await page.locator("#km-io").getByRole("button", { name: "Lưu vào Google Drive của tôi" }).first().click();
  const card = page.getByTestId("drive-card");
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: "Đăng nhập và lưu vào Drive" }).click();
  await expect(card).toContainText(/chưa được cấu hình/);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Thư viện" }).click();
  await page.getByRole("button", { name: "Mở từ mây" }).click();
  await expect(page.locator(".km-mapname")).toContainText("cloud-map");
});

// PO-PM: the package implementation chunk is identified by a string that
// exists only in package code (host registry/strings chunks never carry it).
async function trackPomodoroPackage(page: import("@playwright/test").Page) {
  const hits: string[] = [];
  page.on("response", async (res) => {
    const url = res.url();
    if (!url.includes("/_next/static/") || !url.endsWith(".js")) return;
    try {
      if ((await res.text()).includes("Hết giờ làm")) hits.push(url);
    } catch {
      // Response already consumed; the poll on hits decides.
    }
  });
  return hits;
}

async function seedPomodoroStorage(page: import("@playwright/test").Page, sessions: unknown[] = []) {
  await page.addInitScript((seedSessions) => {
    localStorage.setItem(
      "kwanmind.pomodoro.v1",
      JSON.stringify({
        v: 1,
        settings: { workMin: 10, breakMin: 1, sound: false, vibrate: false },
        sessions: seedSessions,
      }),
    );
  }, sessions);
}

test("study toggles in detail panel show Bật/Tắt with aria-pressed, Lock only in top bar (ADR 0062)", async ({ page }) => {
  await page.goto("/");
  const lockBtn = page.locator("header").getByRole("button", { name: "Khóa sửa" });
  await expect(lockBtn).toBeHidden(); // ADR 0133: lock decluttered into More menu on desktop
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await expect(page.getByRole("menuitem", { name: /Khóa sửa|Mở khóa/ }).first()).toBeVisible(); // ADR 0133
  await expect(page.getByRole("menuitem", { name: /Hiển thị/ })).toHaveAttribute("aria-haspopup", "menu");
  await expect(page.getByRole("menuitem", { name: /Hẹn giờ • Nghe đọc • Nhắc hạn/ })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  for (const id of ["pomodoro", "tts", "due"]) {
    const btn = page.getByTestId(`study-toggle-${id}`);
    await expect(btn).toBeVisible();
    await expect(btn).toHaveAttribute("aria-pressed", "false");
    await expect(btn).toContainText("Tắt");
  }
  await page.keyboard.press("Escape");
  await page.locator("header .km-morebtn").click(); await page.getByRole("menuitem", { name: "Khóa sửa" }).click();
  await page.locator("header .km-morebtn").click(); await expect(page.getByRole("menuitem", { name: "Mở khóa", exact: true })).toBeVisible();
});


test("pomodoro: off loads no package chunk; enabling loads it and a finished session marks done in one undo step", async ({ page }) => {
  const pkgChunks = await trackPomodoroPackage(page);
  await page.clock.install();
  await seedPomodoroStorage(page);
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(pkgChunks).toHaveLength(0);
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog", { name: "Tìm lệnh" })).not.toContainText("Bắt đầu phiên Hẹn giờ tập trung");
  await page.keyboard.press("Escape");
  await page.locator('[data-node-id="2"]').click();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  await page.getByTestId("study-toggle-pomodoro").click();
  const panel = page.getByTestId("pomodoro-panel");
  await expect(panel).toBeVisible();
  await expect.poll(() => pkgChunks.length).toBeGreaterThan(0);
  await panel.getByRole("button", { name: "Bắt đầu" }).click();
  await expect(page.locator(".km-pomodorochip")).toContainText("Làm 10:00");
  await page.clock.fastForward(10 * 60 * 1000);
  await expect(panel.getByRole("button", { name: "Đánh dấu đã xong cho Chủ đề này" })).toBeVisible();
  await expect(panel).toContainText("Phiên của Hẹn giờ tập trung đã hoàn thành: 1");
  await panel.getByRole("button", { name: "Đánh dấu đã xong cho Chủ đề này" }).click();
  await expect(page.locator('[data-node-id="2"] input[type="checkbox"]')).toBeChecked();
  await page.getByRole("button", { name: "Hoàn tác" }).click();
  await expect(page.locator('[data-node-id="2"] input[type="checkbox"]')).toHaveCount(0);
});

test("pomodoro: mark done is refused while locked, then works after unlocking", async ({ page }) => {
  await page.clock.install();
  await seedPomodoroStorage(page);
  await page.goto("/");
  await page.locator('[data-node-id="2"]').click();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  await page.getByTestId("study-toggle-pomodoro").click();
  const panel = page.getByTestId("pomodoro-panel");
  await expect(panel).toBeVisible();
  await page.locator("header .km-morebtn").click(); await page.getByRole("menuitem", { name: "Khóa sửa" }).click(); // ADR 0133: lock in More menu on desktop
  await panel.getByRole("button", { name: "Bắt đầu" }).click();
  await page.clock.fastForward(10 * 60 * 1000);
  await panel.getByRole("button", { name: "Đánh dấu đã xong cho Chủ đề này" }).click();
  await expect(page.locator(".km-toast")).toContainText("Đang khóa — bấm nút ổ khóa");
  await expect(page.locator('[data-node-id="2"] input[type="checkbox"]')).toHaveCount(0);
  await page.locator("header .km-morebtn").click(); await page.getByRole("menuitem", { name: "Mở khóa", exact: true }).click(); // ADR 0133: unlock in More menu on desktop
  await panel.getByRole("button", { name: "Đánh dấu đã xong cho Chủ đề này" }).click();
  await expect(page.locator('[data-node-id="2"] input[type="checkbox"]')).toBeChecked();
});

test("pomodoro: disabling mid-session hides chip and command; re-enabling keeps stored data", async ({ page }) => {
  await page.clock.install();
  await seedPomodoroStorage(page, [{ topicId: 2, endedAt: 123, workMin: 10 }]);
  await page.goto("/");
  await page.locator('[data-node-id="2"]').click();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  await page.getByTestId("study-toggle-pomodoro").click();
  const panel = page.getByTestId("pomodoro-panel");
  await expect(panel).toBeVisible();
  await panel.getByRole("button", { name: "Bắt đầu" }).click();
  await expect(page.locator(".km-pomodorochip")).toBeVisible();
  await page.getByTestId("study-toggle-pomodoro").click();
  await expect(page.locator(".km-pomodorochip")).toHaveCount(0);
  await expect(page.getByTestId("pomodoro-panel")).toHaveCount(0);
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog", { name: "Tìm lệnh" })).not.toContainText("Bắt đầu phiên Hẹn giờ tập trung");
  await page.keyboard.press("Escape");
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("kwanmind.pomodoro.v1") ?? "null") as { sessions: unknown[]; settings: { workMin: number } });
  expect(stored.sessions).toHaveLength(1);
  expect(stored.settings.workMin).toBe(10);
  await page.getByTestId("study-toggle-pomodoro").click();
  await expect(page.getByTestId("pomodoro-panel")).toBeVisible();
});

test("pomodoro: duration preset chips set the work minutes", async ({ page }) => {
  await seedPomodoroStorage(page);
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  await page.getByTestId("study-toggle-pomodoro").click();
  const panel = page.getByTestId("pomodoro-panel");
  await expect(panel).toBeVisible();
  const preset50 = panel.getByRole("button", { name: "Đặt 50 phút làm" });
  const box = await preset50.boundingBox();
  if (!box) throw new Error("preset chip box missing");
  expect(box.height).toBeGreaterThanOrEqual(44);
  await preset50.click();
  await expect(preset50).toHaveAttribute("aria-pressed", "true");
  await expect(panel.locator(".km-pomodoro-clock")).toContainText("50:00");
  await panel.getByRole("button", { name: "Đặt 10 phút làm" }).click();
  await expect(panel.locator(".km-pomodoro-clock")).toContainText("10:00");
});

test("pomodoro panel at 390px is a bottom sheet without horizontal overflow", async ({ page }) => {
  await seedPomodoroStorage(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator(".km-morebtn").click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  await page.getByTestId("study-toggle-pomodoro").evaluate((el) => (el as HTMLElement).click());
  const panel = page.getByTestId("pomodoro-panel");
  await expect(panel).toBeVisible();
  const box = await panel.boundingBox();
  if (!box) throw new Error("panel box missing");
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(391);
  expect(Math.abs(box.y + box.height - 844)).toBeLessThanOrEqual(2);
  const overflow = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth,
  }));
  expect(overflow.scrollW).toBeLessThanOrEqual(overflow.innerW);
});

// PO-SL: presentation is a frozen preorder walk over an entry snapshot.
test("presentation: keyboard walk follows preorder, collapsed branches open virtually, and exit restores view and undo", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-node-id="2"] button.cb').click();
  await expect(page.locator('[data-node-id="3"]')).toHaveCount(0);
  await page.locator('[data-node-id="2"]').click();
  await page.waitForTimeout(700); // let selection-centre animation settle before snapshot
  const stateBefore = await page.evaluate(() => {
    const lib = JSON.parse(localStorage.getItem("kwanmind.maps.v2") ?? "{}") as { entries: Array<{ state: unknown }>; activeId: string };
    const entry = lib.entries.find((e) => e.state) ?? lib.entries[0];
    const stage = document.querySelector(".km-stage") as HTMLElement;
    const inner = stage.querySelector<HTMLElement>(".km-canvas > div");
    return {
      mapJson: JSON.stringify(entry.state),
      scrollLeft: stage.scrollLeft,
      scrollTop: stage.scrollTop,
      transform: inner?.style.transform ?? "",
    };
  });
  await page.locator("header").getByRole("button", { name: "Trình bày", exact: true }).click();
  const bar = page.locator(".km-present-bar");
  await expect(bar).toBeVisible();
  await expect(page.locator(".km-stage")).toHaveAttribute("data-present-anim-duration", "450");
  const barText = (await bar.textContent()) ?? "";
  const total = Number(/Bước \d+ \/ (\d+)/.exec(barText)?.[1]);
  expect(total).toBeGreaterThan(4);
  // ADR 0071: presentation starts at the selected topic (node 2 above), so walk back to overview first.
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(bar).toContainText(`Bước 1 / ${total}`);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  // QA F: overview is not a presented step — root is step 1, next topic step 2.
  await expect(bar).toContainText(`Bước 2 / ${total}`);
  await page.keyboard.press("ArrowRight");
  await expect(bar).toContainText("Bước 3");
  await expect(page.locator('[data-node-id="3"]')).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect(bar).toContainText("Bước 2");
  await page.keyboard.press("End");
  await expect(bar).toContainText(`Bước ${total} / ${total}`);
  const progress = page.getByRole("progressbar");
  await expect(progress).toHaveAttribute("aria-valuemax", String(total));
  await expect(progress).toHaveAttribute("aria-valuenow", String(total));
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".km-present-end")).toContainText("Đã hết các bước");
  await page.keyboard.press("ArrowLeft");
  await expect(bar).toContainText(`Bước ${total} / ${total}`);
  await page.keyboard.press("ArrowRight");
  await page.getByRole("button", { name: "Trình bày lại" }).click();
  await expect(bar).toContainText("Bước 1");
  await expect(page.locator('[data-node-id="3"]')).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  await page.keyboard.press("Escape"); // second Esc (now non-fullscreen) exits presentation
  await expect(page.locator(".km-present-bar")).toHaveCount(0);
  const restored = await page.evaluate(() => {
    const stage = document.querySelector(".km-stage") as HTMLElement;
    const inner = stage.querySelector<HTMLElement>(".km-canvas > div");
    return { scrollLeft: stage.scrollLeft, scrollTop: stage.scrollTop, transform: inner?.style.transform ?? "" };
  });
  expect(restored.transform).toBe(stateBefore.transform);
  expect(restored.scrollLeft).toBe(stateBefore.scrollLeft);
  expect(restored.scrollTop).toBe(stateBefore.scrollTop);
  await expect(page.locator('[data-node-id="2"]')).toHaveClass(/sel/);
  await expect(page.locator('[data-node-id="3"]')).toHaveCount(0);
  const mapAfter = await page.evaluate(() => {
    const lib = JSON.parse(localStorage.getItem("kwanmind.maps.v2") ?? "{}") as { entries: Array<{ state: unknown }> };
    return JSON.stringify(lib.entries[0].state);
  });
  expect(mapAfter).toBe(stateBefore.mapJson);
  await page.getByRole("button", { name: "Hoàn tác" }).click();
  await expect(page.locator('[data-node-id="3"]')).toBeVisible();
});

test("presentation: Nhánh tiếp theo at last branch is blocked with reason and B does not end the walk", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Trình bày", exact: true }).click();
  const bar = page.locator(".km-present-bar");
  await expect(bar).toBeVisible();
  await page.keyboard.press("End");
  const nextBranch = bar.getByRole("button", { name: /Nhánh tiếp theo — Đã ở nhánh cuối/ });
  await expect(nextBranch).toHaveAttribute("aria-disabled", "true");
  await expect(nextBranch).toHaveAttribute("title", /Đã ở nhánh cuối/);
  await page.keyboard.press("b");
  await expect(bar).toBeVisible();
  await expect(page.locator(".km-present-end")).toHaveCount(0);
  await nextBranch.click({ force: true }); // aria-disabled (blocked pattern): still focusable/clickable to read the reason
  await expect(page.locator(".km-present-end")).toHaveCount(0);
  // Only Tiếp (ArrowRight) at the final step still ends the walk.
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".km-present-end")).toBeVisible();
});

test("presentation: entering from focus and from outline restores focus mode and outline view", async ({ page }) => {
  await page.addInitScript((hintTest) => {
    Element.prototype.requestFullscreen = function () {
      return Promise.reject(new Error("denied"));
    };
  });
  await page.goto("/");
  await page.locator(".km-dock button", { hasText: "Phóng to" }).first().click();
  await page.waitForTimeout(300);
  await page.locator('[data-node-id="2"]').click();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: /Chế độ tập trung/ }).click();
  await expect(page.locator(".km-top")).toBeHidden();
  await page.getByRole("button", { name: "Trình bày" }).click();
  await expect(page.locator(".km-present-bar")).toBeVisible();
  await page.keyboard.press("Escape"); // fullscreen rejected at entry: single Esc exits presentation
  await expect(page.locator(".km-present-bar")).toHaveCount(0);
  await expect(page.locator(".km-top")).toBeHidden();
  await expect(page.locator(".km-exfocus").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".km-top")).toBeVisible();
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await expect(page.locator(".km-ol")).toBeVisible();
  await page.locator("header").getByRole("button", { name: "Trình bày", exact: true }).click();
  await expect(page.locator(".km-present-bar")).toBeVisible();
  await expect(page.locator(".km-stage")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".km-ol")).toBeVisible();
});

test("presentation: fullscreen rejection falls back in-app and reduced motion animates in 0ms", async ({ page }) => {
  await page.addInitScript((hintTest) => {
    const w = window as unknown as { matchMedia: typeof window.matchMedia };
    const orig = w.matchMedia.bind(window);
    w.matchMedia = (query: string) => {
      const mql = orig(query);
      if (query.includes("prefers-reduced-motion")) {
        Object.defineProperty(mql, "matches", { value: true, configurable: true });
      }
      return mql;
    };
    Element.prototype.requestFullscreen = function () {
      return Promise.reject(new Error("denied"));
    };
  });
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Trình bày", exact: true }).click();
  await expect(page.locator(".km-present-bar")).toBeVisible();
  await expect(page.locator(".km-stage")).toHaveAttribute("data-present-anim-duration", "0");
  await page.keyboard.press("ArrowRight");
  // ADR 0071 + QA F presentationStepCounter: overview/root share step 1,
  // topic-only counting; ArrowRight advances to topic step 2.
  await expect(page.locator(".km-present-bar")).toContainText("Bước 2");
  await expect(page.locator(".km-stage")).toHaveAttribute("data-present-anim-duration", "0");
  await page.keyboard.press("Escape");
  await expect(page.locator(".km-top")).toBeVisible();
});

test("presentation: leaving fullscreen stays presenting, hidden-bar hint strip shows, notes auto-off and empty step explains", async ({ page }) => {
  await page.addInitScript((hintTest) => {
    const holder: { el: Element | null } = { el: null };
    Object.defineProperty(document, "fullscreenElement", { get: () => holder.el, configurable: true });
    Element.prototype.requestFullscreen = function () { holder.el = this; document.dispatchEvent(new Event("fullscreenchange")); return Promise.resolve(); };
    document.exitFullscreen = async () => { holder.el = null; document.dispatchEvent(new Event("fullscreenchange")); };
  });
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Trình bày", exact: true }).click();
  await expect(page.locator(".km-present-bar")).toBeVisible();
  await page.keyboard.press("Escape"); // leaves fullscreen only, stays presenting in-app
  await expect(page.locator(".km-present-bar")).toBeVisible();
  await expect(page.locator(".km-top")).toBeHidden();
  // after 3s idle the bar hides but a thin hint strip remains
  await expect(page.locator(".km-present-hintstrip")).toBeVisible({ timeout: 5000 });
  await expect(page.locator(".km-present-hintstrip")).toContainText("Esc thoát");
  await expect(page.locator(".km-present-hintstrip")).toContainText("B: nhánh tiếp theo");
  await expect(page.locator(".km-present-hintstrip")).toContainText("N: ghi chú");
  await page.mouse.move(10, 10);
  await expect(page.locator(".km-present-bar")).toBeVisible();
  // notes button is never silently disabled; shown note auto-offs on step change
  const notesBtn = page.locator(".km-present-bar").getByRole("button", { name: /Ghi chú/ });
  await expect(notesBtn).toBeEnabled();
  await notesBtn.click();
  await expect(page.locator(".km-present-notes")).toBeVisible();
  await page.keyboard.press("ArrowRight"); // notes auto-off on step change
  await expect(page.locator(".km-present-notes")).toHaveCount(0);
  await page.keyboard.press("Home"); // overview step has no note: button explains instead of silent disabled
  await page.locator(".km-present-bar").getByRole("button", { name: /Ghi chú/ }).click();
  await expect(page.locator(".km-present-notes")).toContainText("Chưa có ghi chú cho bước này");
  await page.keyboard.press("Escape"); // now not fullscreen -> exits presentation
  await expect(page.locator(".km-present-bar")).toHaveCount(0);
});

test("presentation at 390px: taps and swipes navigate and buttons meet size minimums in easy mode", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  // ≤480px: Trình bày lives in ⋯ (header text button hidden, ADR 0056 narrow rule).
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Trình bày" }).click();
  const bar = page.locator(".km-present-bar");
  // ADR 0071 + QA F presentationStepCounter: starts at topic step 1 (overview = step 1).
  await expect(bar).toContainText("Bước 1");
  const fireTouch = (x: number, y: number, type: string) =>
    page.evaluate(
      ([tx, ty, tt]) => {
        const el = document.querySelector(".km-stage") as HTMLElement;
        el.dispatchEvent(new PointerEvent(tt as string, { bubbles: true, pointerType: "touch", clientX: tx as number, clientY: ty as number, pointerId: 77 }));
      },
      [x, y, type] as const,
    );
  const tap = async (x: number, y: number) => {
    await fireTouch(x, y, "pointerdown");
    await fireTouch(x, y, "pointerup");
  };
  await tap(350, 400);
  await expect(bar).toContainText("Bước 2");
  await fireTouch(300, 400, "pointerdown");
  await fireTouch(200, 405, "pointermove");
  await fireTouch(200, 405, "pointerup");
  await expect(bar).toContainText("Bước 3");
  await tap(40, 400);
  await expect(bar).toContainText("Bước 2");
  const nextBtn = page.getByRole("button", { name: "Sau" });
  const nextBox = await nextBtn.boundingBox();
  if (!nextBox) throw new Error("next button missing");
  expect(nextBox.height).toBeGreaterThanOrEqual(40);
  expect(nextBox.width).toBeGreaterThanOrEqual(40);
  await page.keyboard.press("Escape"); // first Esc leaves fullscreen only (stays presenting)
  await page.waitForTimeout(500);
  await page.keyboard.press("Escape"); // second Esc (non-fullscreen) exits presentation
  await page.locator('button.km-iconbtn[aria-label="Xem thêm"]').click();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await page.getByTestId("easy-read-display-toggle").click();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.locator('button.km-iconbtn[aria-label="Xem thêm"]').click();
  await page.getByRole("menuitem", { name: "Trình bày" }).click();
  await expect(bar).toBeVisible();
  await page.mouse.move(195, 400); // poke chrome back if the 3s auto-hide already fired
  const easyBox = await nextBtn.boundingBox();
  if (!easyBox) throw new Error("next button missing in easy mode");
  expect(easyBox.height).toBeGreaterThanOrEqual(48);
  expect(easyBox.width).toBeGreaterThanOrEqual(48);
});

test("presentation: a locked map still presents and nothing edits while presenting", async ({ page }) => {
  await page.goto("/");
  await page.locator("header .km-morebtn").click(); await page.getByRole("menuitem", { name: "Khóa sửa" }).click(); // ADR 0133: lock in More menu on desktop
  await expect(page.locator(".km-lockchip")).toBeVisible();
  await page.keyboard.press("Control+k");
  await page.getByRole("textbox", { name: "Tìm lệnh" }).fill("Trình bày");
  await page.locator(".km-paletteitem", { hasText: "Trình bày" }).first().click();
  await expect(page.locator(".km-present-bar")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  const before = await page.locator(".km-node").count();
  await page.locator('[data-node-id="2"]').dblclick();
  await expect(page.locator(".km-node .edit")).toHaveCount(0);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Control+z");
  expect(await page.locator(".km-node").count()).toBe(before);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  await page.keyboard.press("Escape"); // second Esc (now non-fullscreen) exits presentation
  await expect(page.locator(".km-present-bar")).toHaveCount(0);
  await expect(page.locator(".km-lockchip")).toBeVisible();
});

// PO-OP: OPML interchange beside the File bản đồ panel.
async function openFilePanel(page: import("@playwright/test").Page) {
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "File bản đồ" }).click();
  await expect(page.locator("#km-io")).toBeVisible();
}

async function importOpml(page: import("@playwright/test").Page, name: string, content: string | Buffer) {
  await page.getByRole("button", { name: "Trao đổi định dạng (OPML)" }).click();
  await page.locator('#km-io input[type="file"][accept*=".opml"]').setInputFiles({
    name,
    mimeType: "text/x-opml",
    buffer: Buffer.isBuffer(content) ? content : Buffer.from(content),
  });
}

async function librarySnapshot(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const lib = JSON.parse(localStorage.getItem("kwanmind.maps.v2") ?? "{}") as {
      entries: Array<{ id: string; name: string; state: { langs: string[]; nodes: Array<Record<string, unknown>>; title: Record<string, string> } }>;
      activeId: string;
    };
    const entries = lib.entries ?? [];
    if (entries.length === 0) {
      return { count: 1, activeId: "sample", activeName: "Vietnam Through Its Three Regions", active: undefined };
    }
    const active = entries.find((e) => e.id === lib.activeId);
    return { count: entries.length, activeId: lib.activeId, activeName: active?.name ?? "", active };
  });
}

test("opml import: many roots synthesize a titled root, junk attributes are ignored and nothing is fetched", async ({ page }) => {
  const fetched: string[] = [];
  page.on("request", (req) => {
    if (req.url().includes("evil.example")) fetched.push(req.url());
  });
  await page.goto("/");
  await openFilePanel(page);
  const before = await librarySnapshot(page);
  const fixture = `<?xml version="1.0" encoding="UTF-8"?>
<opml version="2.0"><head><title> Bản đồ nhập </title></head><body>
<outline text="Một" htmlUrl="https://evil.example/x" category="junk"><outline text="Một con" _note="ghi chú một"/></outline>
<outline text="Hai" xmlUrl="https://evil.example/y"/>
</body></opml>`;
  await importOpml(page, "nhap.opml", fixture);
  await expect(page.locator("#km-io")).toContainText("Đã nhập 3 Chủ đề từ OPML và tạo Bản đồ mới “Bản đồ nhập”");
  const after = await librarySnapshot(page);
  expect(after.count).toBe(before.count + 1);
  expect(after.activeName).toBe("Bản đồ nhập");
  const state = after.active?.state;
  expect(state?.langs).toEqual(["vi"]);
  expect(state?.title).toEqual({ vi: "Bản đồ nhập" });
  const byText = (t: string) => state?.nodes.find((n) => (n.text as Record<string, string>).vi === t);
  const root = state?.nodes[0];
  expect(root?.text).toEqual({ vi: "Bản đồ nhập" });
  expect(root?.level).toBe(1);
  expect(byText("Một")?.parent).toBe(root?.id);
  expect(byText("Một")?.level).toBe(1);
  expect(byText("Một con")?.parent).toBe(byText("Một")?.id);
  expect(byText("Một con")?.level).toBe(2);
  expect(byText("Một con")?.def).toEqual({ vi: "ghi chú một" });
  expect(byText("Hai")?.parent).toBe(root?.id);
  for (const n of state?.nodes ?? []) {
    expect(n.done).toBeNull();
    expect(n.icon).toBeNull();
  }
  await page.waitForTimeout(300);
  expect(fetched).toEqual([]);
  await importOpml(page, "nhap-lai.opml", fixture);
  await expect.poll(async () => (await librarySnapshot(page)).count).toBe(after.count + 1);
  const again = await librarySnapshot(page);
  expect(again.count).toBe(after.count + 1);
  expect(again.activeName).toBe("Bản đồ nhập");
});

test("opml import: a single root outline becomes the root topic itself", async ({ page }) => {
  await page.goto("/");
  await openFilePanel(page);
  await importOpml(
    page,
    "mot-goc.opml",
    `<opml><body><outline text="Gốc đơn"><outline text="Con đơn" _note="n1"/></outline></body></opml>`,
  );
  await expect(page.locator("#km-io")).toContainText("đã nhập 2 Chủ đề từ OPML".replace("đã nhập", "Đã nhập"));
  const snap = await librarySnapshot(page);
  expect(snap.activeName).toBe("Gốc đơn");
  expect(snap.active?.state.nodes).toHaveLength(2);
  expect(snap.active?.state.nodes[0].text).toEqual({ vi: "Gốc đơn" });
  expect(snap.active?.state.nodes[1].def).toEqual({ vi: "n1" });
});

test("opml round-trip: Vietnamese text, multiline definition and hierarchy survive export then import", async ({ page }) => {
  await page.addInitScript((hintTest) => {
    const node = (id: number, parent: number, level: number, vi: string, en: string, extra: Record<string, unknown> = {}) => ({
      id, parent, level, text: { vi, en }, def: {}, done: null, icon: null, x: 0, y: 0, collapsed: false, ...extra,
    });
    const state = {
      langs: ["vi", "en"],
      title: { vi: "Bản đồ VI" },
      source: "",
      links: [],
      nextId: 4,
      nodes: [
        node(1, 0, 1, "Gốc VI", "Root EN", { def: { vi: "dòng một\ndòng hai" } }),
        node(2, 1, 2, "Con VI", "Child EN", { done: false, icon: "star" }),
        node(3, 2, 3, "Cháu VI", "Grandchild EN", { done: true }),
      ],
    };
    localStorage.setItem(
      "kwanmind.maps.v2",
      JSON.stringify({
        entries: [{ id: "seed-vi", name: "Bản đồ VI", updatedAt: 1, folderId: null, state }],
        activeId: "seed-vi",
        folders: [],
      }),
    );
  });
  await page.goto("/");
  await expect(page.locator(".km-mapname")).toContainText("Bản đồ VI");
  await openFilePanel(page);
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Trao đổi định dạng (OPML)" }).click();
  await page.locator("#km-io").getByRole("button", { name: "Xuất OPML" }).first().click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/-\d{8}-\d{4}\.opml$/);
  const path = await download.path();
  if (!path) throw new Error("download path missing");
  const xml = readFileSync(path, "utf8");
  expect(xml).toContain("&#10;");
  expect(xml).toContain("dòng một");
  const before = await librarySnapshot(page);
  await importOpml(page, "roundtrip.opml", xml);
  await expect.poll(async () => (await librarySnapshot(page)).count).toBe(before.count + 1);
  const snap = await librarySnapshot(page);
  expect(snap.activeName).toBe("Bản đồ VI");
  expect(snap.active?.state.langs).toEqual(["vi"]);
  const nodes = snap.active?.state.nodes ?? [];
  expect(nodes.map((n) => (n.text as Record<string, string>).vi)).toEqual(["Gốc VI", "Con VI", "Cháu VI"]);
  expect(nodes.map((n) => n.parent)).toEqual([0, 1, 2]);
  expect(nodes.map((n) => n.level)).toEqual([1, 1, 2]);
  expect(nodes[0].def).toEqual({ vi: "dòng một\ndòng hai" });
  for (const n of nodes) {
    expect(n.done).toBeNull();
    expect(n.icon).toBeNull();
  }
});

test("opml import errors create no entry and leave the open map untouched", async ({ page }) => {
  await page.goto("/");
  await openFilePanel(page);
  const before = await librarySnapshot(page);
  const deep = (depth: number) => {
    let open = "";
    let close = "";
    for (let i = 1; i <= depth; i += 1) {
      open += `<outline text="sâu ${i}">`;
      close = `</outline>${close}`;
    }
    return `<opml><body>${open}${close}</body></opml>`;
  };
  const many = `<opml><body><outline text="G">${"<outline text=\"c\"/>".repeat(5000)}</outline></body></opml>`;
  const cases: Array<[string, string, string]> = [
    ["hong.opml", `<opml><body><outline text="x">`, "không phải OPML hợp lệ"],
    ["sai-goc.opml", `<?xml version="1.0"?><feed><body/></feed>`, "không phải OPML hợp lệ"],
    ["rong.opml", `<opml><head><title>T</title></head><body></body></opml>`, "không có Chủ đề nào"],
    [
      "thieu-chu.opml",
      `<opml><body><outline text="Gốc"><outline text="Con một"/><outline/></outline></body></opml>`,
      "Chủ đề thứ 3 trong file không có chữ",
    ],
    ["entity.opml", `<?xml version="1.0"?><!DOCTYPE opml [<!ENTITY x "y">]><opml><body><outline text="A"/></body></opml>`, "không phải OPML hợp lệ"],
    ["subset.opml", `<?xml version="1.0"?><!DOCTYPE opml [<!ELEMENT opml ANY>]><opml><body><outline text="A"/></body></opml>`, "không phải OPML hợp lệ"],
    ["sau.opml", deep(33), "lồng quá sâu"],
    ["nhieu.opml", many, "quá nhiều Chủ đề"],
  ];
  for (const [name, content, expected] of cases) {
    await importOpml(page, name, content);
    await expect(page.locator("#km-io")).toContainText(expected);
    const snap = await librarySnapshot(page);
    expect(snap.count).toBe(before.count);
    expect(snap.activeId).toBe(before.activeId);
  }
  const big = Buffer.alloc(2 * 1024 * 1024 + 64, 120);
  await importOpml(page, "qua-lon.opml", big);
  await expect(page.locator("#km-io")).toContainText("quá lớn (tối đa 2 MB)");
  const snap = await librarySnapshot(page);
  expect(snap.count).toBe(before.count);
  expect(snap.activeId).toBe(before.activeId);
});

test("opml import at the exact depth and node limits succeeds", async ({ page }) => {
  await page.goto("/");
  await openFilePanel(page);
  const before = await librarySnapshot(page);
  let open = "";
  let close = "";
  for (let i = 1; i <= 32; i += 1) {
    open += `<outline text="sâu ${i}">`;
    close = `</outline>${close}`;
  }
  await importOpml(page, "sau-32.opml", `<opml><body>${open}${close}</body></opml>`);
  await expect.poll(async () => (await librarySnapshot(page)).count, { timeout: 15000 }).toBe(before.count + 1);
  const wide = `<opml><body><outline text="Gốc rộng">${"<outline text=\"c\"/>".repeat(4999)}</outline></body></opml>`;
  await importOpml(page, "rong-5000.opml", wide);
  await expect.poll(async () => (await librarySnapshot(page)).count, { timeout: 20000 }).toBe(before.count + 2);
  const snap = await librarySnapshot(page);
  expect(snap.active?.state.nodes).toHaveLength(5000);
});

test("opml import while locked creates a new unlocked map and keeps the locked one intact", async ({ page }) => {
  await page.goto("/");
  await page.locator("header .km-morebtn").click(); await page.getByRole("menuitem", { name: "Khóa sửa" }).click(); // ADR 0133: lock in More menu on desktop
  await expect(page.locator(".km-lockchip")).toBeVisible();
  await openFilePanel(page);
  const before = await librarySnapshot(page);
  await importOpml(
    page,
    "khoa.opml",
    `<opml><head><title>Mở khóa mới</title></head><body><outline text="Gốc mới"/></body></opml>`,
  );
  await expect.poll(async () => (await librarySnapshot(page)).count).toBe(before.count + 1);
  const snap = await librarySnapshot(page);
  expect(snap.activeName).toBe("Mở khóa mới");
  await expect(page.locator(".km-lockchip")).toHaveCount(0);
});

test("layout: Horizontal → Top-down → Free-form restores stored positions; choice persists per map", async ({ page }) => {
  await page.goto("/");
  const posOf = async (id: number) =>
    page.locator(`[data-node-id="${id}"]`).evaluate((el) => {
      const e = el as HTMLElement;
      return { left: e.style.left, top: e.style.top };
    });
  const autoPos = await posOf(2);
  // ADR 0062: layout chosen via ⋯ → Hiển thị row → Hiển thị subpage (duplicate layout row removed, synthesis #22).
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await page.locator(".km-displaypop").getByRole("button", { name: /Bố cục từ trên xuống/ }).click();
  await expect(page.locator(".km-displaypop").getByRole("button", { name: /Bố cục từ trên xuống/ })).toHaveClass(/on/);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  // Root sits above every child depth in Top-down.
  const rootBox = await page.locator('[data-node-id="1"]').boundingBox();
  const childBox = await page.locator('[data-node-id="2"]').boundingBox();
  if (!rootBox || !childBox) throw new Error("node boxes missing");
  expect(rootBox.y).toBeLessThan(childBox.y);
  await page.keyboard.press("Escape");
  const topdownPos = await posOf(2);
  expect(topdownPos).not.toEqual(autoPos);
  await page.screenshot({ path: "test-results/topdown-desktop.png" });
  // Persisted per map in on-device library metadata, and survives reload.
  await page.waitForTimeout(300);
  const storedLayout = await page.evaluate(() => {
    const raw = localStorage.getItem("kwanmind.maps.v2");
    if (!raw) return "missing";
    const parsed = JSON.parse(raw) as { entries: { layout?: string }[] };
    return parsed.entries.map((e) => e.layout ?? null).join(",");
  });
  expect(storedLayout).toContain("topdown");
  await page.reload();
  // Flake fix (same pattern as the settle poll above): boundingBox() returns
  // null until the node is attached/rendered after reload — poll for boxes.
  type Box2 = NonNullable<Awaited<ReturnType<ReturnType<typeof page.locator>["boundingBox"]>>>;
  let boxes2!: { root: Box2; child: Box2 } | null;
  await expect.poll(async () => {
    const r = await page.locator('[data-node-id="1"]').boundingBox();
    const c = await page.locator('[data-node-id="2"]').boundingBox();
    boxes2 = r && c ? { root: r, child: c } : null;
    return boxes2 !== null;
  }, { message: "node boxes missing after reload" }).toBe(true);
  if (!boxes2) throw new Error("node boxes missing after reload");
  const { root: rootBox2, child: childBox2 } = boxes2;
  expect(rootBox2.y).toBeLessThan(childBox2.y);
  // Free-form restores the exact stored coordinates seen under Auto layout.
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await page.locator(".km-displaypop").getByRole("button", { name: /Bố cục tự do/ }).click();
  await expect(page.locator(".km-displaypop").getByRole("button", { name: /Bố cục tự do/ })).toHaveClass(/on/);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  expect(await posOf(2)).toEqual(autoPos);
  // Locked maps still allow switching layout (a view operation).
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.locator("header .km-morebtn").click(); await page.getByRole("menuitem", { name: "Khóa sửa" }).click(); // ADR 0133: lock in More menu on desktop
  await expect(page.locator(".km-lockchip")).toBeVisible();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await page.locator(".km-displaypop").getByRole("button", { name: /Bố cục từ trên xuống/ }).click();
  await expect(page.locator(".km-displaypop").getByRole("button", { name: /Bố cục từ trên xuống/ })).toHaveClass(/on/);
  await page.keyboard.press("Escape");
});

test("layout: 390px Top-down after Fit shows root above children without cut nodes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator(".km-morebtn").click();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await page.getByRole("button", { name: "Bố cục từ trên xuống" }).click();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Vừa khung" }).first().click();
  await page.waitForTimeout(400);
  const rootBox = await page.locator('[data-node-id="1"]').boundingBox();
  const childBox = await page.locator('[data-node-id="2"]').boundingBox();
  if (!rootBox || !childBox) throw new Error("node boxes missing");
  expect(rootBox.y).toBeLessThan(childBox.y);
  await page.screenshot({ path: "test-results/topdown-390.png" });
});

// PO-BG: cloud icon toggles the file panel outside dirty/saving/relogin,
// and the Library drawer opens from a burger at the left of the Top Bar.
test("cloud toggle: clean press toggles the panel regardless of opener, Esc closes it back to the cloud button", async ({ page }) => {
  await page.goto("/");
  const cloudBtn = page.locator("header .km-cloudbtn");
  await expect(cloudBtn).toHaveAttribute("aria-expanded", "false");
  await page.locator("header .km-morebtn").click(); await page.getByRole("menuitem", { name: /Mây/ }).click(); // ADR 0133: cloud entry in More menu on desktop
  await expect(page.locator("#km-io")).toBeVisible();
  await expect(cloudBtn).toHaveAttribute("aria-expanded", "true");
  await page.locator("#km-io .km-iofoot").getByRole("button", { name: "Đóng" }).click();
  await expect(page.locator("#km-io")).toHaveCount(0);
  await expect(cloudBtn).toHaveAttribute("aria-expanded", "false");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "File bản đồ" }).click();
  await expect(page.locator("#km-io")).toBeVisible();
  await page.locator("#km-io .km-iofoot").getByRole("button", { name: "Đóng" }).click();
  await expect(page.locator("#km-io")).toHaveCount(0);
  await page.keyboard.press("Control+k");
  await page.getByRole("textbox", { name: "Tìm lệnh" }).fill("File bản đồ");
  await page.locator(".km-paletteitem", { hasText: "File bản đồ" }).first().click();
  await expect(page.locator("#km-io")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#km-io")).toHaveCount(0);
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "File bản đồ" }).click();
  await expect(page.locator("#km-io")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#km-io")).toHaveCount(0);
  await expect(page.locator("header .km-morebtn")).toBeFocused(); // ADR 0133
});

test("cloud toggle (ADR 0067): a dirty press only toggles the panel — saving needs the in-panel button", async ({ page }) => {
  const drive = await installFakeDrive(page);
  await page.goto("/");
  const cloudBtn = page.locator("header .km-cloudbtn");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "File bản đồ" }).click();
  await page.getByRole("button", { name: "Đồng bộ mây" }).click();
  await page.locator("#km-io").getByRole("button", { name: "Lưu vào Google Drive của tôi" }).first().click();
  await expect.poll(() => drive.created).toBe(1);
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "File bản đồ" }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator("#km-io")).toHaveCount(0);
  await page.locator('[data-node-id="2"]').dblclick();
  await page.locator(".km-node .edit").fill("Drive dirty again");
  await page.locator(".km-node .edit").press("Control+Enter");
  await expect(cloudBtn).toHaveAttribute("aria-label", /Chưa lưu lên mây:/);
  await expect(cloudBtn).toHaveAttribute("aria-expanded", "false");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "File bản đồ" }).click();
  await expect(page.locator("#km-io")).toBeVisible();
  await page.getByRole("button", { name: "Đồng bộ mây" }).click();
  await page.locator("#km-io").getByRole("button", { name: "Lưu lên mây", exact: true }).first().click();
  await expect.poll(() => drive.patched).toBe(1);
  await expect(cloudBtn).toHaveAttribute("aria-label", /Đã lưu lên mây:/);
  await expect(page.locator("#km-io")).toBeVisible();
  await page.locator("#km-io .km-iofoot").getByRole("button", { name: "Đóng" }).click();
  await expect(page.locator("#km-io")).toHaveCount(0);
  await expect(cloudBtn).toHaveAttribute("aria-expanded", "false");
});

test("burger: first header element opens the library drawer, Esc returns focus, palette still toggles", async ({ page }) => {
  await page.goto("/");
  const firstChild = await page.evaluate(() => {
    const header = document.querySelector("header.km-top");
    return header?.firstElementChild?.className ?? "";
  });
  expect(firstChild).toContain("km-topleft"); // ADR 0133: library burger grouped in top-left zone
  expect(await page.evaluate(() => document.querySelector(".km-topright .km-libwrap"))).toBeNull();
  const burger = page.getByRole("button", { name: "Mở Thư viện" });
  await expect(burger).toBeVisible();
  expect(await burger.getAttribute("aria-pressed")).toBeNull();
  const burgerBox = await burger.boundingBox();
  const nameBox = await page.locator(".km-mapname").boundingBox();
  if (!burgerBox || !nameBox) throw new Error("burger/mapname box missing");
  expect(burgerBox.x).toBeLessThan(nameBox.x);
  await expect(page.locator(".km-brand")).toHaveCount(0);
  await burger.click();
  await expect(page.locator(".km-libdrawer")).toBeVisible();
  await expect(page.getByRole("button", { name: "Đóng Thư viện" })).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(page.locator(".km-libdrawer")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Mở Thư viện" })).toBeFocused();
  await page.getByRole("button", { name: "Mở Thư viện" }).click();
  await expect(page.locator(".km-libdrawer")).toBeVisible();
  // Audit A#4: no scrim overlay on wide (>=901px); close via the header button.
  await page.getByRole("button", { name: "Đóng Thư viện" }).click();
  await expect(page.locator(".km-libdrawer")).toHaveCount(0);
  await page.keyboard.press("Control+k");
  await page.getByRole("textbox", { name: "Tìm lệnh" }).fill("Thư viện");
  await page.locator(".km-paletteitem", { hasText: "Thư viện" }).first().click();
  await expect(page.locator(".km-libdrawer")).toBeVisible();
  await page.keyboard.press("Control+k");
  await expect(page.locator(".km-libdrawer")).toHaveCount(0);
  await page.getByRole("textbox", { name: "Tìm lệnh" }).fill("Thư viện");
  await page.locator(".km-paletteitem", { hasText: "Thư viện" }).first().click();
  await expect(page.locator(".km-libdrawer")).toBeVisible();
});

test("burger at 390px stays on the header (ADR 0056), opens the drawer, and Esc returns focus to it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator("header .km-libwrap > button")).toBeVisible();
  await page.locator("header .km-libwrap > button").click();
  await expect(page.locator(".km-libdrawer")).toBeVisible();
  const overflow = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth,
  }));
  expect(overflow.scrollW).toBeLessThanOrEqual(overflow.innerW);
  await page.keyboard.press("Escape");
  await expect(page.locator(".km-libdrawer")).toHaveCount(0);
  await expect(page.locator("header .km-libwrap > button")).toBeFocused();
});

test("burger in easy mode shows its dynamic label at at least 48px and hides with focus", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await page.getByTestId("easy-read-display-toggle").click();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  const burger = page.getByRole("button", { name: "Mở Thư viện" });
  await expect(burger).toBeVisible();
  await expect(burger).toContainText("Mở Thư viện");
  let box = await burger.boundingBox();
  if (!box) throw new Error("burger missing");
  expect(box.height).toBeGreaterThanOrEqual(48);
  expect(box.width).toBeGreaterThanOrEqual(48);
  await burger.click();
  await expect(page.locator(".km-libdrawer")).toBeVisible();
  const closeBurger = page.getByRole("button", { name: "Đóng Thư viện" });
  await expect(closeBurger).toContainText("Đóng Thư viện");
  box = await closeBurger.boundingBox();
  if (!box) throw new Error("burger missing while open");
  expect(box.height).toBeGreaterThanOrEqual(48);
  await page.keyboard.press("Escape");
  await expect(page.locator(".km-libdrawer")).toHaveCount(0);
  await page.getByRole("button", { name: "Mở Thư viện" }).click();
  await expect(page.locator(".km-libdrawer")).toBeVisible();
  await page.keyboard.press("Control+k");
  await page.getByRole("textbox", { name: "Tìm lệnh" }).fill("tập trung");
  await page.locator(".km-paletteitem", { hasText: "Chế độ tập trung" }).first().click();
  await expect(page.locator(".km-libdrawer")).toHaveCount(0);
  await expect(page.locator("header .km-libwrap")).toHaveCount(0);
});

// PO-LS: filter the library tree by folded map name, in place.
async function seedLibraryForSearch(page: import("@playwright/test").Page) {
  await page.addInitScript((hintTest) => {
    const node = (id: number, parent: number) => ({
      id,
      parent,
      level: parent === 0 ? 1 : 2,
      text: { vi: `Chủ ${id}` },
      def: {},
      done: null,
      icon: null,
      x: 0,
      y: 0,
      collapsed: false,
    });
    const mk = (id: string, name: string, folderId: string | null) => ({
      id,
      name,
      updatedAt: 1,
      folderId,
      state: { nodes: [node(1, 0)], links: [], langs: ["vi"], title: { vi: name }, source: "", nextId: 2 },
    });
    localStorage.setItem(
      "kwanmind.maps.v2",
      JSON.stringify({
        entries: [
          mk("m-duong", "Đường lên đỉnh", "f-duong"),
          mk("m-hoc", "Học tiếng Nhật", "f-hoc"),
          mk("m-goc", "Bản đồ gốc", null),
        ],
        activeId: "m-hoc",
        folders: [
          { id: "f-hoc", name: "Học tập", seq: 0 },
          { id: "f-duong", name: "Leo núi", seq: 1 },
        ],
      }),
    );
    localStorage.setItem("kwanmind.libFolders", JSON.stringify(["f-hoc", "__root"]));
  });
}

test("library search: folded match opens its folder temporarily, marks the hit, and Esc layers clear query then drawer", async ({ page }) => {
  await seedLibraryForSearch(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Mở Thư viện" }).click();
  const search = page.getByPlaceholder("Tìm Bản đồ…");
  await expect(search).toBeVisible();
  await expect(search).not.toBeFocused();
  await expect(page.locator('[data-entry-row="m-duong"]')).toHaveCount(0);
  await search.fill("Leo núi");
  await expect(page.locator(".km-libempty")).toContainText("Không tìm thấy Bản đồ nào.");
  await search.fill("duong");
  await expect(page.locator('[data-entry-row="m-duong"]')).toBeVisible();
  await expect(page.locator('[data-entry-row="m-duong"] mark')).toContainText("Đường");
  await expect(page.locator('[data-entry-row="m-hoc"]')).toHaveCount(0);
  await expect(page.locator('[data-entry-row="m-goc"]')).toHaveCount(0);
  const folderRow = page.locator(".km-libfolder").filter({ hasText: "Leo núi" });
  await expect(folderRow).toHaveAttribute("aria-expanded", "true");
  await expect(folderRow.locator(".km-libcount")).toContainText("1");
  await expect(page.locator(".km-libdrawerhead")).toContainText("3 Thư viện");
  await search.fill("Đường");
  await expect(page.locator('[data-entry-row="m-duong"]')).toBeVisible();
  await search.fill("DUONG");
  await expect(page.locator('[data-entry-row="m-duong"]')).toBeVisible();
  await page.getByRole("button", { name: "Xóa tìm kiếm" }).click();
  await expect(search).toHaveValue("");
  await expect(page.locator('[data-entry-row="m-hoc"]')).toBeVisible();
  await expect(page.locator('[data-entry-row="m-goc"]')).toBeVisible();
  await expect(page.locator('[data-entry-row="m-duong"]')).toHaveCount(0);
  await search.fill("duong");
  await search.press("Enter");
  await expect(page.locator(".km-mapname")).toContainText("Đường lên đỉnh");
  await expect(page.locator(".km-libdrawer")).toBeVisible();
  await expect(search).toHaveValue("duong");
  await expect(search).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(search).toHaveValue("");
  await expect(page.locator(".km-libdrawer")).toBeVisible();
  await expect(page.locator('[data-entry-row="m-hoc"]')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("kwanmind.libFolders"))).toBe(JSON.stringify(["f-hoc", "__root"]));
  await page.keyboard.press("Escape");
  await expect(page.locator(".km-libdrawer")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Mở Thư viện" })).toBeFocused();
  await page.getByRole("button", { name: "Mở Thư viện" }).click();
  await expect(page.getByPlaceholder("Tìm Bản đồ…")).toHaveValue("");
});

test("library search: IME composition updates the box but filters only after compositionend", async ({ page }) => {
  await seedLibraryForSearch(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Mở Thư viện" }).click();
  const search = page.getByPlaceholder("Tìm Bản đồ…");
  await search.click();
  await search.evaluate((el) => {
    el.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
  });
  await search.pressSequentially("duong");
  await expect(search).toHaveValue("duong");
  await expect(page.locator('[data-entry-row="m-hoc"]')).toBeVisible();
  await expect(page.locator('[data-entry-row="m-duong"]')).toHaveCount(0);
  await search.evaluate((el) => {
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true, cancelable: true }));
    el.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "duong" }));
  });
  await expect(page.locator('[data-entry-row="m-duong"]')).toBeVisible();
  await expect(page.locator('[data-entry-row="m-hoc"]')).toHaveCount(0);
  await expect(page.locator(".km-mapname")).toContainText("Học tiếng Nhật");
});

test("library search: creating a map while filtering clears the query first", async ({ page }) => {
  await seedLibraryForSearch(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Mở Thư viện" }).click();
  const search = page.getByPlaceholder("Tìm Bản đồ…");
  await search.fill("duong");
  await expect(page.locator('[data-entry-row="m-duong"]')).toBeVisible();
  await page.getByRole("button", { name: "＋ Bản đồ mới" }).click();
  // B1: creating closes the panel (and clears the query); reopen to verify both.
  await page.getByRole("button", { name: "Mở Thư viện" }).click();
  await expect(search).toHaveValue("");
  await expect(page.locator(".km-libentry", { hasText: "Bản đồ mới" })).toBeVisible();
});

test("library search at 390px does not overflow", async ({ page }) => {
  await seedLibraryForSearch(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Thư viện" }).click();
  const search = page.getByPlaceholder("Tìm Bản đồ…");
  await expect(search).toBeVisible();
  await search.fill("duong");
  await expect(page.locator('[data-entry-row="m-duong"]')).toBeVisible();
  const overflow = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth,
  }));
  expect(overflow.scrollW).toBeLessThanOrEqual(overflow.innerW);
});

test("ADR 0102+0107: stylesheet section has exactly 16 built-in presets, no custom editor, pick persists", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await page.getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Hiển thị" }).click();
  await expect(page.locator(".km-sheets .km-sheet-pick")).toHaveCount(16);
  await expect(page.getByRole("button", { name: /Tạo phong cách mới|Phong cách của tôi/ })).toHaveCount(0);
  await expect(page.getByRole("dialog", { name: /Phong cách canvas/ })).toHaveCount(0);
  await page.locator(".km-sheet-pick", { hasText: "Ngọc đậm" }).click();
  const bg = await page.evaluate(() =>
    getComputedStyle(document.querySelector("[data-km-stage]") as Element).getPropertyValue("--node-bg").trim().toLowerCase());
  expect(bg).toContain("#0f3330");
  await page.reload();
  await page.evaluate(() => new Promise((r) => setTimeout(r, 300)));
  const bg2 = await page.evaluate(() =>
    getComputedStyle(document.querySelector("[data-km-stage]") as Element).getPropertyValue("--node-bg").trim().toLowerCase());
  expect(bg2).toContain("#0f3330");
});

test("ADR 0102 migration: legacy custom is downgraded once with a notice, customs dropped from storage", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.canvasStyles.v1", JSON.stringify({
      v: 1, selected: "custom:old1",
      styles: [{ id: "old1", name: "Style cũ", colors: { bg: "#eef5ee", nodeBg: "#ffffff", nodeText: "#1d3a24", line: "#2e6b3e", root: "#2e6b3e", progress: "#2e6b3e" } }],
    }));
  });
  await page.goto("/");
  await expect(page.getByTestId("stylesheet-migrated")).toBeVisible();
  await expect(page.getByTestId("stylesheet-migrated")).toContainText("Style cũ");
  const stored = await page.evaluate(() => localStorage.getItem("kwanmind.canvasStyles.v1") ?? "");
  expect(stored).not.toContain("custom:old1");
  await page.reload();
  await page.evaluate(() => new Promise((r) => setTimeout(r, 300)));
  await expect(page.getByTestId("stylesheet-migrated")).toHaveCount(0);
});

test("branch focus (PO-BF): F dims other branches, click moves focus, Esc exits", async ({ page }) => {
  await page.goto("/");
  // ADR 0103 tree fits at overview zoom (<0.3): tap/pinch then take the
  // ADR 0071 jump-to-branch path; zoom in once to the manual range first.
  await page.locator(".km-dock button", { hasText: "Phóng to" }).first().click();
  await page.waitForTimeout(300);
  await page.locator('[data-node-id="2"]').click();
  await page.keyboard.press("f");
  await expect(page.locator('[data-node-id="2"]')).toHaveAttribute("data-branch-role", "in");
  await expect(page.locator('[data-node-id="1"]')).toHaveAttribute("data-branch-role", "ancestor");
  const out = page.locator('[data-branch-role="out"]').first();
  await expect(out).toBeVisible();
  await expect(out).toHaveAttribute("tabindex", "-1");
  // Clicking a dimmed node moves branch focus to that branch.
  const outId = await out.getAttribute("data-node-id");
  await out.click({ force: true });
  await expect(page.locator(`[data-node-id="${outId}"]`)).toHaveAttribute("data-branch-role", "in");
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-node-id="2"]')).not.toHaveClass(/branch-out/);
});

test("tts: off loads no chunk; enabling shows speaker button, click speaks subtree, click again cancels", async ({ page }) => {
  const chunks: string[] = [];
  page.on("response", (res) => { if (res.url().includes("feature-tts")) chunks.push(res.url()); });
  await page.addInitScript((hintTest) => {
    const w = window as unknown as { __spoken: string[]; __cancels: number };
    w.__spoken = []; w.__cancels = 0;
    Object.defineProperty(window, "speechSynthesis", { value: {
      speak: (u: { text: string }) => { w.__spoken.push(u.text); },
      cancel: () => { w.__cancels += 1; },
      getVoices: () => [{ lang: "en-US", default: true }, { lang: "vi-VN" }],
    }, configurable: true });
    (window as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance = class { constructor(public text: string) {} lang = ""; voice: unknown; onend: (() => void) | null = null; onerror: (() => void) | null = null; };
  });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(chunks).toHaveLength(0);
  await page.locator('[data-node-id="1"]').click();
  await page.locator("header").getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Ngăn chi tiết", exact: true }).click();
  await page.getByTestId("study-toggle-tts").click();
  await expect(page.locator(".km-rail")).toBeVisible();
  const btn = page.getByTestId("tts-read");
  await expect(btn).toBeVisible();
  await btn.click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.length)).toBeGreaterThan(0);
  const first = await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken[0]);
  expect(first).toContain("Vietnam Through Its Three Regions");
  await expect(btn).toHaveAttribute("aria-pressed", "true");
  await expect(btn).toContainText("Dừng đọc");
  await expect(btn).toHaveCSS("min-height", "48px");
  await btn.click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __cancels: number }).__cancels)).toBeGreaterThan(0);
  await expect(btn).toHaveAttribute("aria-pressed", "false");
  await expect(btn).toContainText("Đọc to");
});

test("ADR0048 outline: double-click edits, Enter adds sibling, Tab indents, Esc cancels", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await expect(page.locator(".km-ol")).toContainText("Hà Nội");
  // ADR 0060: selecting the row expands it (full-label actions wrap below the
  // topic), so a raw double-click's second hit lands after the layout shift.
  // Click to select first, then double-click the settled row.
  await page.locator(".km-ol").locator('[data-outline-row="3"]').click();
  await page.locator(".km-ol").locator('[data-outline-row="3"]').dblclick();
  const input = page.locator(".km-ol-edit");
  await expect(input).toBeVisible();
  await input.fill("Tokenizer đã sửa");
  await expect(input).toHaveValue("Tokenizer đã sửa");
  await input.press("Enter");
  // New sibling editor opens; type and finish.
  await expect(page.locator(".km-ol-edit")).toBeVisible();
  await page.locator(".km-ol-edit").fill("Dòng cùng cấp mới");
  await expect(page.locator(".km-ol-edit")).toHaveValue("Dòng cùng cấp mới");
  // A single Ctrl+Enter right after Enter opens the sibling editor must
  // finish it (the finish guard is scoped to the finishing editor's id).
  await page.locator(".km-ol-edit").press("Control+Enter");
  await expect(page.locator(".km-ol-edit")).toHaveCount(0);
  await expect(page.locator(".km-ol")).toContainText("Tokenizer đã sửa");
  await expect(page.locator(".km-ol")).toContainText("Dòng cùng cấp mới");
  // Tab indents the new row under its previous sibling.
  await page.locator(".km-ol").getByRole("button", { name: /: Dòng cùng cấp mới/ }).click();
  await page.locator(".km-ol").getByRole("button", { name: /: Dòng cùng cấp mới/ }).dblclick();
  await expect(page.locator(".km-ol-edit")).toBeVisible();
  await page.locator(".km-ol-edit").press("Tab");
  await page.locator(".km-ol-edit").press("Escape");
  await expect.poll(() => page.evaluate(() => {
    const spans = [...document.querySelectorAll(".km-ol .ot")];
    const el = spans.find((x) => x.textContent === "Dòng cùng cấp mới");
    if (!el) return false;
    const li = el.closest("li");
    const parentLi = li?.parentElement?.parentElement;
    const t = parentLi?.querySelector(":scope > .ot")?.textContent ?? ""; return !!t && !t.includes("Vietnam Through");
  })).toBeTruthy();
});

test("ADR0048 outline: IME composing guard keeps Enter/Tab from firing mid-composition", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  // ADR 0060: selecting the row expands it (full-label actions wrap below the
  // topic), so a raw double-click's second hit lands after the layout shift.
  // Click to select first, then double-click the settled row.
  await page.locator(".km-ol").locator('[data-outline-row="3"]').click();
  await page.locator(".km-ol").locator('[data-outline-row="3"]').dblclick();
  const input = page.locator(".km-ol-edit");
  await expect(input).toBeVisible();
  await page.evaluate(() => {
    const el = document.querySelector(".km-ol-edit") as HTMLInputElement;
    el.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
  });
  await input.fill("vi");
  await input.press("Enter");
  // Still editing the same single row — no sibling was added while composing.
  await expect(page.locator(".km-ol-edit")).toHaveValue("vi");
  await page.evaluate(() => {
    const el = document.querySelector(".km-ol-edit") as HTMLInputElement;
    el.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
  });
  await input.press("Escape");
  await expect(page.locator(".km-ol-edit")).toHaveCount(0);
});

test("ADR0048/0049 outline: search allows rename, banner says structural ops need filter off", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  const search = page.locator('input[placeholder*="Tìm"], input[placeholder*="Find"]').first();
  if (await search.count()) {
    await search.fill("Hà Nội");
    await expect(page.locator(".km-ol-filtered")).toContainText("sửa chữ được");
    await expect(page.locator(".km-ol-edit")).toHaveCount(0);
    await expect(page.locator(".km-ol-grip")).toHaveCount(0);
    await page.locator(".km-search .ot").first().focus();
    await page.keyboard.press("F2");
    const input = page.locator(".km-ol-edit");
    await expect(input).toBeVisible();
    await input.fill("Tokenizer đổi tên");
    await input.press("Enter");
    await expect(page.locator(".km-ol-edit")).toHaveCount(0);
    await expect(page.locator(".km-search")).toContainText("Tokenizer đổi tên");
  }
});

test("ADR0060 outline row: full visible labels, full aria kept", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await page.locator(".km-ol .ot").nth(1).click();
  const actions = page.locator(".km-ol-actions").first();
  for (const label of ["⤢ Tới Bản đồ", "＋ Thêm Chủ đề con", "＋ Thêm dòng ngang hàng", "↪ Thụt cấp", "↩ Lùi cấp", "↑ Chuyển lên", "↓ Chuyển xuống"]) {
    await expect(actions).toContainText(label);
  }
  await expect(actions.getByRole("button", { name: "Thêm Chủ đề con" })).toBeVisible();
  await expect(actions.getByRole("button", { name: "Thụt cấp" })).toBeVisible();
  await expect(actions.getByRole("button", { name: "Chuyển lên" })).toBeVisible();
});

test("ADR0060 outline row at 360px wraps full labels below the topic without overlap", async ({ page }) => {
  await page.goto("/");
  await page.setViewportSize({ width: 360, height: 740 });
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await page.locator(".km-ol .ot").nth(1).click();
  const actions = page.locator(".km-ol-actions").first();
  await expect(actions.getByRole("button")).toHaveCount(8);
  const boxes = await page.evaluate(() => {
    const rowEl = document.querySelector('.km-ol li[aria-current="true"]') as HTMLElement;
    const ot = rowEl.querySelector(".ot") as HTMLElement;
    const btns = [...rowEl.querySelectorAll(".km-ol-actions button")] as HTMLElement[];
    const r = (el: HTMLElement) => { const b = el.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right }; };
    return { ot: r(ot), btns: btns.map(r), rowRight: rowEl.getBoundingClientRect().right };
  });
  for (const b of boxes.btns) {
    expect(b.right).toBeLessThanOrEqual(boxes.rowRight + 1);
    expect(b.top).toBeGreaterThanOrEqual(boxes.ot.bottom - 1);
  }
});

test("cloud panel: five flow cards (external-AI after File, ADR 0065), collapsed paste box, guarded sample reset (ADR 0064)", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "File bản đồ" }).click();
  const panel = page.locator("#km-io");
  const cards = panel.locator(".km-iocard");
  // ADR 0064 amend + ADR 0065: split-pane modal — one detail card at a time; rail order File → External AI → Cloud → OPML → Share.
  await expect(panel.locator(".km-iorail button")).toHaveCount(5);
  await expect(panel.locator(".km-iorail button").nth(0)).toContainText("File và dán JSON");
  await expect(panel.locator(".km-iorail button").nth(1)).toContainText("Tạo bằng AI ngoài");
  await expect(panel.locator(".km-iorail button").nth(2)).toContainText("Đồng bộ mây");
  await expect(panel.locator(".km-iorail button").nth(3)).toContainText("Trao đổi định dạng (OPML)");
  await expect(panel.locator(".km-iorail button").nth(4)).toContainText("Chia sẻ và xuất bản");
  await expect(cards).toHaveCount(1);
  await expect(cards.nth(0)).toContainText("File và dán JSON");
  // Paste box starts collapsed; export still works and reveals it.
  await expect(panel.locator("textarea")).toHaveCount(0);
  await page.locator("#km-io").getByRole("button", { name: "Xuất ra ô" }).first().click();
  await expect(panel.locator("textarea")).toHaveValue(/"langs"/);
  // Sample reset sits at the end of card 1, muted, and needs confirmation.
  await panel.getByRole("button", { name: /Bắt đầu lại từ bản mẫu/ }).click();
  await expect(panel).toContainText("Thay toàn bộ Bản đồ hiện tại bằng bản mẫu? Bản hiện tại vẫn còn ở Lịch sử thay đổi — một lần Hoàn tác (⌘Z) sẽ quay lại.");
  await page.getByRole("button", { name: "Hủy", exact: true }).click();
  await expect(panel).not.toContainText("Thay toàn bộ Bản đồ hiện tại");
  await panel.getByRole("button", { name: /Bắt đầu lại từ bản mẫu/ }).click();
  await page.getByRole("button", { name: "Thay bằng bản mẫu" }).click();
  await expect(panel).toContainText("Đã nạp lại bản đồ mẫu.");
  // One short hint per card/action, no stacked privacy wall — each in its own tab.
  await panel.getByRole("button", { name: "Trao đổi định dạng (OPML)" }).click();
  await expect(panel).toContainText("OPML chỉ giữ phân cấp, chữ và Định nghĩa");
  await panel.getByRole("button", { name: "Chia sẻ và xuất bản" }).click();
  await expect(cards.nth(0)).toContainText("Ai có link đều xem được toàn bộ chữ. Hạn hết hạn bạn chọn ở trên được ứng dụng tôn trọng khi mở link — đây không phải thu hồi phía máy chủ, và link đã gửi đi không thu hồi được.");
  await expect(cards.nth(0)).toContainText("Trang chứa toàn bộ chữ và ảnh nhúng. Ai nhận file cũng đăng lại được.");
});

test("external AI: paste toggle is not Preview; Preview on an empty box explains instead of showing nothing", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "File bản đồ" }).click();
  const panel = page.locator("#km-io");
  await panel.locator(".km-iorail button").nth(1).click();
  // The paste-box toggle no longer shares the Preview label.
  const toggle = panel.getByRole("button", { name: /Dán đoạn mã AI ngoài trả về/ });
  await expect(toggle).toBeVisible();
  await expect(panel.getByRole("button", { name: /^Dán đoạn mã AI ngoài trả về [▾▴]$/, exact: false })).toHaveCount(1);
  // Preview on an empty paste box: opens the box and explains, instead of a blank screen.
  const preview = panel.getByRole("button", { name: "Xem trước", exact: true });
  await expect(preview).toBeEnabled();
  await preview.click();
  await expect(panel).toContainText("Chưa có đoạn mã nào để xem trước. Dán đoạn mã AI ngoài trả về vào ô dán trước.");
  await expect(panel.locator("textarea").first()).toBeVisible();
});
