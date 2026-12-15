import { expect, test, type Page } from "@playwright/test";

// Audit C gaps (PO-O3/O4/O6/O8/O9/O10): outline preview toggle default,
// thumbnail vs missing-blob, link glyph, horizontal drag-level feedback,
// multi-select = one Undo (incl. anchor reversal), outline PDF options.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.easyRead", "on");
    localStorage.setItem("kwanmind.recentChanges.seen.v1", JSON.stringify({ stamp: "1.4.1" }));
    localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
    const hintIds = ["child", "auto", "topdown", "balanced", "radial", "free", "edit", "crosslink", "outline", "level", "lock", "longpress", "doubletap", "grip"];
    localStorage.setItem("kwanmind.hints.v1", JSON.stringify(Object.fromEntries(hintIds.map((id) => [id, { n: 99, off: true }]))));
  });
});
async function openOutline(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await expect(page.locator(".km-ol")).toBeVisible();
}
/** Export the sample map, mutate its TopicInput tree, re-import it as current. */
type TopicInputLike = { im?: unknown; u?: string; c?: TopicInputLike[] };
async function importMutatedSample(page: Page, mutate: (root: TopicInputLike) => void) {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "Thêm" }).click();
  await page.getByRole("menuitem", { name: "File bản đồ" }).click();
  await page.getByRole("button", { name: /Dán JSON thủ công/ }).click();
  const box = page.locator("#km-io textarea");
  await page.locator("#km-io").getByRole("button", { name: "Xuất ra ô" }).first().click();
  const file = JSON.parse(await box.inputValue());
  mutate(file.root);
  await box.fill(JSON.stringify(file));
  await page.locator("#km-io").getByRole("button", { name: "Nhập từ ô" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Thay bản đồ hiện tại" }).click();
  await expect(page.locator("#km-io")).toContainText("Hoàn tác");
  await page.locator("#km-io .km-iofoot").getByRole("button", { name: "Đóng" }).click();
}
const img = (r: string) => ({ r, h: "a".repeat(64), b: 100, w: 8, ht: 8, m: "image/jpeg" });

test("O8: horizontal row drag shows live feedback, drags right to indent and left to outdent", async ({ page }) => {
  await openOutline(page);
  const rows = page.locator("[data-outline-row]");
  let target: string | null = null; let before = "";
  for (let i = 0; i < (await rows.count()); i++) {
    const label = (await rows.nth(i).getAttribute("aria-label")) ?? "";
    const m = label.match(/^Mức 2, Chủ đề 1\.(\d+):/);
    if (m && Number(m[1]) > 1) { target = await rows.nth(i).getAttribute("data-outline-row"); before = label; break; }
  }
  expect(target, "level-2 row with previous sibling").toBeTruthy();
  const ev = (type: string, dx: number) => page.evaluate(([id, t, d]: [string, string, number]) => {
    const el = document.querySelector<HTMLElement>(`[data-outline-row="${id}"]`); if (!el) throw new Error("row gone");
    const r = el.getBoundingClientRect();
    const targetEl = t === "pointerup" ? window : (el.closest("li") ?? el);
    targetEl.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, clientX: r.left + 5 + d, clientY: r.top + r.height / 2, pointerId: 7, pointerType: "mouse", button: 0, isPrimary: true }));
  }, [target!, type, dx] as [string, string, number]);
  await ev("pointerdown", 0); await ev("pointermove", 90);
  await expect(page.locator(`li[data-outline-id="${target}"][data-drag-level="in"]`)).toBeVisible();
  await expect(page.locator(`li[data-outline-id="${target}"] .km-ol-draghint`)).toContainText("↪");
  await ev("pointerup", 90);
  await expect.poll(async () => (await page.locator(`[data-outline-row="${target}"]`).getAttribute("aria-label")) ?? "").toMatch(/^Mức 3,/);
  // Drag a fresh level-3 leaf back out to level 2.
  let leaf: string | null = null;
  for (let i = 0; i < (await rows.count()); i++) {
    const label = (await rows.nth(i).getAttribute("aria-label")) ?? "";
    if (/^Mức 3, Chủ đề 1\.1\.1:/.test(label)) { leaf = await rows.nth(i).getAttribute("data-outline-row"); break; }
  }
  expect(leaf, "level-3 leaf row").toBeTruthy();
  const evLeaf = (type: string, dx: number) => page.evaluate(([id, t, d]: [string, string, number]) => {
    const el = document.querySelector<HTMLElement>(`[data-outline-row="${id}"]`); if (!el) throw new Error("leaf gone");
    const r = el.getBoundingClientRect();
    const targetEl = t === "pointerup" ? window : (el.closest("li") ?? el);
    targetEl.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, clientX: r.left + 5 + d, clientY: r.top + r.height / 2, pointerId: 7, pointerType: "mouse", button: 0, isPrimary: true }));
  }, [leaf!, type, dx] as [string, string, number]);
  await evLeaf("pointerdown", 0); await evLeaf("pointermove", -90);
  await expect(page.locator(`li[data-outline-id="${leaf}"][data-drag-level="out"]`)).toBeVisible();
  await expect(page.locator(`li[data-outline-id="${leaf}"] .km-ol-draghint`)).toContainText("↩");
  await evLeaf("pointerup", -90);
  await expect.poll(async () => (await page.locator(`[data-outline-row="${leaf}"]`).getAttribute("aria-label")) ?? "").toMatch(/^Mức 2,/);
  const beforeLabel = (await page.locator(`[data-outline-row="${target}"]`).getAttribute("aria-label")) ?? "";
  await page.evaluate((id: string) => {
    const el = document.querySelector<HTMLElement>(`[data-outline-row="${id}"]`); if (!el) throw new Error("row gone");
    const r = el.getBoundingClientRect(); const x0 = r.left + 5, y0 = r.top + r.height / 2;
    const li = el.closest("li") ?? el;
    const opts = (clientX: number) => ({ bubbles: true, cancelable: true, clientX, clientY: y0, pointerId: 7, pointerType: "mouse", button: 0, isPrimary: true });
    li.dispatchEvent(new PointerEvent("pointerdown", opts(x0)));
    window.dispatchEvent(new PointerEvent("pointermove", opts(x0 + 20)));
    window.dispatchEvent(new PointerEvent("pointerup", opts(x0 + 20)));
  }, target!);
  expect((await page.locator(`[data-outline-row="${target}"]`).getAttribute("aria-label")) ?? "").toBe(beforeLabel);
});

test("O3: definition preview is OFF by default and clamps to one ellipsised line when on", async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem("kwanmind.outlineShowDefs.v1"));
  await openOutline(page);
  const toggle = page.locator(".km-ol-showdefs");
  await expect.poll(async () => page.locator(".km-ol-showdefs").count(), { timeout: 20000 }).toBeGreaterThan(0);
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".km-ol-defpreview")).toHaveCount(0);
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await page.setViewportSize({ width: 380, height: 900 }); // narrow: longest preview must clip
  const previews = page.locator(".km-ol-defpreview");
  await expect.poll(async () => previews.count()).toBeGreaterThan(0);
  await expect(previews.first()).toBeVisible();
  // The longest definition preview must be visually truncated to one line.
  const clipped = await previews.evaluateAll((els) => {
    const rows = els.map((el) => ({ len: el.textContent?.length ?? 0, sw: el.scrollWidth, cw: el.clientWidth, cs: getComputedStyle(el).textOverflow, ws: getComputedStyle(el).whiteSpace }));
    return rows.sort((a, b) => b.len - a.len)[0];
  });
  expect(clipped).toBeTruthy();
  expect(clipped.ws).toBe("nowrap");
  expect(clipped.cs).toBe("ellipsis");
  expect(clipped.sw).toBeGreaterThan(clipped.cw);
});

test("O6+O4: link extra gets a visible glyph; present image renders thumbnail, missing blob renders placeholder", async ({ page }) => {
  await page.goto("/");
  // Seed a present blob into the media store before importing its ref.
  await page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((res, rej) => { const r = indexedDB.open("kwanmind-media", 1); r.onupgradeneeded = () => r.result.createObjectStore("images"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    await new Promise<void>((res, rej) => { const t = db.transaction("images", "readwrite"); t.objectStore("images").put(new Blob(["x"], { type: "image/jpeg" }), "img-present.jpg"); t.oncomplete = () => res(); t.onerror = () => rej(t.error); });
    db.close();
  });
  await importMutatedSample(page, (root) => {
    const north = root.c?.[0]; const central = root.c?.[1];
    if (north) north.im = img("img-present.jpg"); // Miền Bắc: present
    if (central) { central.im = img("img-missing.jpg"); central.u = "https://example.com/mien-trung"; } // Miền Trung: missing + link
  });
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await expect(page.locator(".km-ol")).toBeVisible();
  const rowLi = (name: string) => page.locator("[data-outline-row]", { hasText: name }).first().locator("xpath=ancestor::li[1]");
  const north = rowLi("The North");
  await expect(north.locator("img.km-ol-thumb")).toHaveCount(1);
  const central = rowLi("The Central");
  await expect(central.locator(".km-ol-thumbmissing")).toContainText("Ảnh ở trên máy khác");
  await expect(central.locator('xpath=./span[contains(@class,"km-ol-extra")]')).toContainText("🔗"); // O6 visible link glyph (direct child, not nested rows)
});

test("O9: anchor reversal narrows the range; batch delete is exactly one Undo", async ({ page }) => {
  await openOutline(page);
  const rows = page.locator("[data-outline-row]");
  await rows.nth(1).focus();
  await page.keyboard.press("Shift+ArrowDown");
  await page.keyboard.press("Shift+ArrowDown");
  await expect(page.locator(".km-ol-multibar")).toContainText("3");
  // Reverse back toward the anchor: selection shrinks to anchor..current.
  await page.keyboard.press("Shift+ArrowUp");
  await expect(page.locator(".km-ol-multibar")).toContainText("2 Chủ đề đã chọn");
  const selIds = await page.locator(".km-ol li.km-ol-multi").evaluateAll((els) => els.map((e) => e.getAttribute("data-outline-id")));
  expect(selIds.length).toBe(2);
  await page.locator(".km-ol-multibar").getByRole("button", { name: /Xóa/ }).click();
  await expect.poll(() => page.locator(".km-ol li.km-ol-multi").count()).toBe(0);
  for (const id of selIds) await expect(page.locator(`.km-ol li[data-outline-id="${id}"]`)).toHaveCount(0);
  // ONE global Undo restores the whole batch (single commit in studio wiring).
  await page.getByRole("button", { name: "Hoàn tác", exact: true }).click();
  for (const id of selIds) await expect(page.locator(`.km-ol li[data-outline-id="${id}"]`)).toHaveCount(1);
  // Batch done-toggle likewise restores with one Undo.
  await rows.nth(1).focus();
  await page.keyboard.press("Shift+ArrowDown");
  const doneCount = () => page.locator('.km-ol [aria-label*="(đã xong)"]').count();
  const baseline = await doneCount(); // sample already has some done topics
  await page.locator(".km-ol-multibar").getByRole("button", { name: /đã xong/ }).click();
  await expect.poll(doneCount).toBeGreaterThan(baseline);
  await page.getByRole("button", { name: "Hoàn tác", exact: true }).click();
  await expect.poll(doneCount).toBe(baseline);
});

test("O10: outline PDF download fires with and without Định nghĩa / Nhãn màu options", async ({ page }) => {
  await openOutline(page);
  await expect(page.locator(".km-ol-exportbar")).toBeVisible();
  const plain = page.waitForEvent("download");
  await page.locator(".km-ol-exportbar").getByRole("button", { name: "Xuất PDF Dàn ý" }).click();
  const d1 = await plain;
  expect(d1.suggestedFilename()).toMatch(/-dan-y\.pdf$/);
  await page.locator(".km-ol-exportbar").getByLabel(/Kèm Định nghĩa/).check();
  await page.locator(".km-ol-exportbar").getByLabel(/Kèm Nhãn màu/).check();
  const rich = page.waitForEvent("download");
  await page.locator(".km-ol-exportbar").getByRole("button", { name: "Xuất PDF Dàn ý" }).click();
  const d2 = await rich;
  expect(d2.suggestedFilename()).toMatch(/-dan-y\.pdf$/);
});
