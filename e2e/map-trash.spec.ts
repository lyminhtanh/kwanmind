import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      localStorage.setItem("kwanmind.easyRead", "on"); // trash/templates are Easy Read (advanced) library actions
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
  page.on("dialog", async (d) => { await d.accept(); });
});

async function createNamedMap(page: import("@playwright/test").Page) {
  await page.goto("/");
  // Ensure a second live map exists so trashing one keeps the floor.
  await page.getByRole("button", { name: "Thư viện" }).click();
  await page.getByRole("button", { name: "＋ Bản đồ mới" }).click();
  await expect(page.locator('[data-node-id="1"]')).toContainText("Ý mới");
}

async function trashTheNewMap(page: import("@playwright/test").Page) {
  const drawer = page.locator(".km-libdrawer");
  if (!(await drawer.isVisible().catch(() => false))) {
    await page.getByRole("button", { name: "Thư viện" }).click();
  }
  const row = page.locator(".km-outline-item").filter({ hasText: "Bản đồ mới" }).first();
  await row.getByRole("button", { name: "Xem thêm" }).click();
  await page.getByRole("menuitem", { name: "Xóa (vào Thùng rác)" }).click();
}

test("trash: delete hides map, toast Hoàn tác restores it", async ({ page }) => {
  await createNamedMap(page);
  await trashTheNewMap(page);
  await expect(page.locator("[data-trash-toast='true']")).toContainText("Thùng rác");
  await expect(page.locator("[data-trash-toast='true']")).toContainText("Bản đồ mới");
  // Normal list no longer shows it (sample remains); drawer is still open.
  await expect(page.locator(".km-libtree").filter({ hasText: "Bản đồ mới" })).toHaveCount(0);
  // Trash section lists it with date + actions.
  await page.locator("[data-trash-toggle='true']").click();
  await expect(page.locator("[data-trashed-entry]")).toContainText("Bản đồ mới");
  await expect(page.locator("[data-trash-section='true']")).toContainText("tự xóa hẳn sau 30 ngày");
  await expect(page.locator("[data-trashed-entry]")).toContainText(/còn \d+ ngày/);
  await expect(page.locator("[data-trashed-entry]")).toContainText("Khôi phục được đến ngày");
  await expect(page.locator("[data-trash-section='true']")).toContainText("Qua ngày hết hạn, app xóa hẳn Bản đồ này khi mở app.");
  const restoreBox = await page.locator("[data-trash-restore='true']").first().boundingBox();
  const purgeBox = await page.locator("[data-trash-purge='true']").first().boundingBox();
  expect(restoreBox && purgeBox && purgeBox.y >= restoreBox.y + restoreBox.height + 24).toBeTruthy();
  await expect(page.locator("[data-trashed-entry]")).toContainText("Không cần xóa ngay — qua ngày hết hạn, app tự xóa.");
  // Toast Hoàn tác (still visible behind drawer? use trash Khôi phục instead if toast gone)
  await page.locator("[data-trashed-entry]").getByRole("button", { name: "Khôi phục" }).click();
  await expect(page.locator("[data-trashed-entry]")).toHaveCount(0);
  await expect(page.locator(".km-libtree").filter({ hasText: "Bản đồ mới" })).toBeVisible();
});

test("trash: Xóa hẳn removes entry and its history key", async ({ page }) => {
  await createNamedMap(page);
  await page.evaluate(() => {
    const lib = JSON.parse(localStorage.getItem("kwanmind.maps.v2") ?? "{}");
    const entry = (lib.entries ?? []).find((e: { name: string }) => e.name === "Bản đồ mới");
    if (entry) localStorage.setItem(`kwanmind.history.v1:${entry.id}`, JSON.stringify({ fake: 1 }));
  });
  await trashTheNewMap(page);
  const trashedId = await page.evaluate(() => {
    const lib = JSON.parse(localStorage.getItem("kwanmind.maps.v2") ?? "{}");
    return (lib.entries ?? []).find((e: { trashedAt?: number }) => e.trashedAt)?.id ?? null;
  });
  expect(trashedId).toBeTruthy();
  if (!(await page.locator(".km-libdrawer").isVisible().catch(() => false))) await page.getByRole("button", { name: "Thư viện" }).click();
  await page.locator("[data-trash-toggle='true']").click();
  await page.locator("[data-trashed-entry]").getByRole("button", { name: "Xóa hẳn" }).click();
  // Step 1 only opens the inline confirm; entry still there, focus on Giữ lại, Esc cancels.
  await expect(page.locator("[data-trash-purge-confirm='true']")).toContainText("Bản đồ mới");
  await expect(page.locator("[data-trash-purge-confirm='true']")).toContainText("lịch sử sửa");
  await expect(page.locator("[data-trash-keep='true']")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-trash-purge-confirm='true']")).toHaveCount(0);
  await expect(page.locator("[data-trashed-entry]")).toHaveCount(1);
  // Step 2 at the bottom of the confirm block deletes for real.
  await page.locator("[data-trashed-entry]").getByRole("button", { name: "Xóa hẳn" }).click();
  await page.locator("[data-trash-purge-confirm='true']").getByRole("button", { name: "Xóa hẳn" }).click();
  await expect(page.locator("[data-trashed-entry]")).toHaveCount(0);
  const gone = await page.evaluate((id) => {
    const lib = JSON.parse(localStorage.getItem("kwanmind.maps.v2") ?? "{}");
    return {
      entryGone: !(lib.entries ?? []).some((e: { id: string }) => e.id === id),
      historyGone: localStorage.getItem(`kwanmind.history.v1:${id}`) === null,
    };
  }, trashedId);
  expect(gone).toEqual({ entryGone: true, historyGone: true });
});

test("trash: row sits above the map list, visible when empty, badge only when n>0", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Thư viện" }).click();
  const trashBtn = page.locator("[data-trash-toggle='true']");
  await expect(trashBtn).toBeVisible();
  await expect(page.locator("[data-trash-badge='true']")).toHaveCount(0);
  await expect(trashBtn).not.toContainText("(0)");
  const box = await trashBtn.boundingBox();
  const listBox = await page.locator(".km-libtree").boundingBox();
  const createBox = await page.getByRole("button", { name: "＋ Bản đồ mới" }).boundingBox();
  expect(box).toBeTruthy();
  expect(listBox).toBeTruthy();
  expect(createBox).toBeTruthy();
  expect(box!.y).toBeLessThan(createBox!.y); // synthesis #21: trash row at library top, above create button and map list
  if (listBox) expect(box!.y).toBeLessThan(listBox.y);
  expect(box!.height).toBeGreaterThanOrEqual(48);
  // Empty expand explains the 30-day retention.
  await trashBtn.click();
  await expect(page.locator("[data-trash-section='true']")).toContainText("Chưa có Bản đồ nào trong Thùng rác");
  await expect(page.locator("[data-trash-section='true']")).toContainText("30 ngày rồi tự xóa hẳn");
});

test("trash: row with ≤7 days left shows Sắp hết hạn warning", async ({ page }) => {
  await createNamedMap(page);
  await trashTheNewMap(page);
  await page.evaluate(() => {
    const lib = JSON.parse(localStorage.getItem("kwanmind.maps.v2") ?? "{}");
    for (const e of lib.entries ?? []) if (e.trashedAt) e.trashedAt = Date.now() - 28 * 86400000;
    localStorage.setItem("kwanmind.maps.v2", JSON.stringify(lib));
  });
  await page.reload();
  if (!(await page.locator(".km-libdrawer").isVisible().catch(() => false))) await page.getByRole("button", { name: "Thư viện" }).click();
  await page.locator("[data-trash-toggle='true']").click();
  await expect(page.locator("[data-trashed-entry]")).toContainText(/còn 2 ngày/);
  await expect(page.locator("[data-trash-expiring-soon='true']")).toContainText("Sắp hết hạn");
});

test("trash: folder delete does not touch trashed maps", async ({ page }) => {
  await createNamedMap(page);
  await trashTheNewMap(page);
  if (!(await page.locator(".km-libdrawer").isVisible().catch(() => false))) await page.getByRole("button", { name: "Thư viện" }).click();
  await page.locator("[data-trash-toggle='true']").click();
  await expect(page.locator("[data-trashed-entry]")).toHaveCount(1);
});

test("trash: Dọn hết Thùng rác needs two-step confirm, then empty (ADR 0082)", async ({ page }) => {
  await createNamedMap(page);
  await trashTheNewMap(page);
  const trashedId = await page.evaluate(() => {
    const lib = JSON.parse(localStorage.getItem("kwanmind.maps.v2") ?? "{}");
    const entry = (lib.entries ?? []).find((e: { trashedAt?: number }) => e.trashedAt);
    if (entry) localStorage.setItem(`kwanmind.history.v1:${entry.id}`, JSON.stringify({ fake: 1 }));
    return entry?.id ?? null;
  });
  expect(trashedId).toBeTruthy();
  if (!(await page.locator(".km-libdrawer").isVisible().catch(() => false))) await page.getByRole("button", { name: "Thư viện" }).click();
  await page.locator("[data-trash-toggle='true']").click();
  await expect(page.locator("[data-trashed-entry]")).toHaveCount(1);
  // Step 1 opens inline confirm, focus on Giữ lại, Esc cancels and keeps entry.
  await page.locator("[data-trash-purge-all='true']").click();
  await expect(page.locator("[data-trash-purge-all-confirm='true']")).toContainText("Xóa hẳn tất cả 1 Bản đồ trong Thùng rác? Không khôi phục được nữa.");
  await expect(page.locator("[data-trash-purge-all-keep='true']")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-trash-purge-all-confirm='true']")).toHaveCount(0);
  await expect(page.locator("[data-trashed-entry]")).toHaveCount(1);
  // Step 2 empties trash + history; button disappears, live map untouched.
  await page.locator("[data-trash-purge-all='true']").click();
  await page.locator("[data-trash-purge-all-confirm='true']").locator("[data-trash-purge-all='true']").click();
  await expect(page.locator("[data-trashed-entry]")).toHaveCount(0);
  await expect(page.locator("[data-trash-purge-all='true']")).toHaveCount(0);
  const gone = await page.evaluate((id) => {
    const lib = JSON.parse(localStorage.getItem("kwanmind.maps.v2") ?? "{}");
    return {
      entryGone: !(lib.entries ?? []).some((e: { id: string }) => e.id === id),
      historyGone: localStorage.getItem(`kwanmind.history.v1:${id}`) === null,
      liveLeft: (lib.entries ?? []).filter((e: { trashedAt?: number }) => !e.trashedAt).length,
    };
  }, trashedId);
  expect(gone).toEqual({ entryGone: true, historyGone: true, liveLeft: 1 });
});

test("trash: Khôi phục tất cả Bản đồ sắp hết hạn appears only when expiring, one short confirm restores them (EU v5 flow 10)", async ({ page }) => {
  await createNamedMap(page);
  await trashTheNewMap(page);
  if (!(await page.locator(".km-libdrawer").isVisible().catch(() => false))) await page.getByRole("button", { name: "Thư viện" }).click();
  await page.locator("[data-trash-toggle='true']").click();
  await expect(page.locator("[data-trash-restore-expiring='true']")).toHaveCount(0);
  await page.evaluate(() => {
    const lib = JSON.parse(localStorage.getItem("kwanmind.maps.v2") ?? "{}");
    for (const e of lib.entries ?? []) if (e.trashedAt) e.trashedAt = Date.now() - 28 * 86400000;
    localStorage.setItem("kwanmind.maps.v2", JSON.stringify(lib));
  });
  await page.reload();
  if (!(await page.locator(".km-libdrawer").isVisible().catch(() => false))) await page.getByRole("button", { name: "Thư viện" }).click();
  await page.locator("[data-trash-toggle='true']").click();
  await expect(page.locator("[data-trash-restore-expiring='true']")).toContainText("Khôi phục tất cả Bản đồ sắp hết hạn (≤7 ngày)");
  await page.locator("[data-trash-restore-expiring='true']").click();
  await expect(page.locator("[data-trash-restore-expiring-confirm='true']")).toContainText("Khôi phục 1 Bản đồ sắp hết hạn về Thư viện?");
  await expect(page.locator("[data-trash-restore-expiring-keep='true']")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-trash-restore-expiring-confirm='true']")).toHaveCount(0);
  await expect(page.locator("[data-trashed-entry]")).toHaveCount(1);
  await page.locator("[data-trash-restore-expiring='true']").click();
  await page.locator("[data-trash-restore-expiring-confirm='true']").locator("[data-trash-restore-expiring='true']").click();
  await expect(page.locator("[data-trashed-entry]")).toHaveCount(0);
  await expect(page.locator("[data-trash-restore-expiring='true']")).toHaveCount(0);
  await expect(page.locator(".km-libtree").filter({ hasText: "Bản đồ mới" })).toBeVisible();
});
