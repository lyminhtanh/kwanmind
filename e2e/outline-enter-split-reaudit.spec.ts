// Reaudit final blocker 3 (2026-12-15): "Enter-split not reproduced live
// (End+Enter on root and child rows: 28->28 rows, edit just committed)".
// Replays the exact audit steps corrected: click into the row, F2 to open
// the in-cell editor (focus asserted), place the caret with
// End / an explicit middle position, then Enter / Alt+Enter. Root has no
// sibling topic to split into, so End+Enter on the root commits without
// changing the row count by design (OutlineView excludes id 1; the pure
// rule splitTopicAt returns id -1 for the root). Child topics split at End
// (second half empty -> new "Ý mới" sibling) and in the middle.
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("kwanmind.easyRead", "on")); // ADR 0145: spec needs Dàn ý
});

async function openOutline(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Dàn ý", exact: true }).click();
  await expect(page.locator(".km-ol")).toBeVisible();
}

async function openEditor(page: import("@playwright/test").Page, id: string) {
  const row = page.locator(".km-ol").locator(`[data-outline-row="${id}"]`);
  await row.scrollIntoViewIfNeeded();
  await expect(row).toBeVisible();
  await row.click();
  await expect(row).toBeFocused();
  // F2 on the focused row opens the in-cell editor (OutlineView row
  // onKeyDown). A click+double-click sequence races the row's own
  // double-tap-to-edit click handler: the dblclick's second click can land
  // after the editor replaced the span, so no editor appears (the observed
  // root-row flake). F2 is deterministic.
  await page.keyboard.press("F2");
  const editor = page.locator(".km-ol-edit");
  await expect(editor).toBeVisible();
  await expect(editor).toBeFocused();
  return editor;
}

async function commit(editor: import("@playwright/test").Locator) {
  await expect.poll(async () => {
    if (await editor.count()) await editor.press("Control+Enter");
    return editor.count();
  }).toBe(0);
}

test("reaudit blocker 3: End+Enter on the root commits without splitting (root has no sibling)", async ({ page }) => {
  await openOutline(page);
  const rows = page.locator("[data-outline-row]");
  const before = await rows.count();
  const editor = await openEditor(page, "1");
  await page.keyboard.press("End");
  await expect.poll(() => editor.evaluate((el) => (el as HTMLInputElement).selectionStart)).toBe(
    await editor.evaluate((el) => (el as HTMLInputElement).value.length),
  );
  await page.keyboard.press("Enter");
  await expect(editor).toHaveCount(0);
  // Count only after the commit has rendered (editor gone, row span back).
  await expect.poll(() => rows.count()).toBe(before);
});

test("reaudit blocker 3: End+Enter on a child topic splits into a new sibling (row count +1)", async ({ page }) => {
  await openOutline(page);
  const rows = page.locator("[data-outline-row]");
  const before = await rows.count();
  const editor = await openEditor(page, "3");
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await expect(editor).toBeVisible();
  await expect(editor).toHaveValue("Ý mới");
  // While the new sibling is being edited, the original row renders as the
  // input (no [data-outline-row]), so the visible row count is unchanged —
  // the exact 28->28 reading from the audit. The split is proven by the
  // editor content above and the count after committing below.
  expect(await rows.count()).toBe(before);
  await commit(editor);
  await expect(page.locator(".km-ol")).toContainText("Ý mới");
  expect(await rows.count()).toBe(before + 1);
});

test("reaudit blocker 3: Enter at caret middle splits; Backspace at position 0 merges back", async ({ page }) => {
  await openOutline(page);
  const rows = page.locator("[data-outline-row]");
  const before = await rows.count();
  const editor = await openEditor(page, "3");
  await editor.fill("Token phần hai");
  await editor.evaluate((el) => { (el as HTMLInputElement).setSelectionRange(5, 5); });
  await page.keyboard.press("Enter");
  await expect(editor).toHaveValue("phần hai");
  expect(await rows.count()).toBe(before); // editing row is an input, see above
  await editor.evaluate((el) => { (el as HTMLInputElement).setSelectionRange(0, 0); });
  await page.keyboard.press("Backspace");
  await expect(editor).toHaveValue("Token phần hai");
  expect(await rows.count()).toBe(before - 1); // merged row is the editing input
  await commit(editor);
  expect(await rows.count()).toBe(before);
});

test("reaudit blocker 3: Alt+Enter at End on a child topic splits like Enter", async ({ page }) => {
  await openOutline(page);
  const rows = page.locator("[data-outline-row]");
  const before = await rows.count();
  const editor = await openEditor(page, "3");
  await page.keyboard.press("End");
  await page.keyboard.press("Alt+Enter");
  await expect(editor).toBeVisible();
  await expect(editor).toHaveValue("Ý mới");
  // While the new sibling is being edited, the original row renders as the
  // input (no [data-outline-row]), so the visible row count is unchanged —
  // the exact 28->28 reading from the audit. The split is proven by the
  // editor content above and the count after committing below.
  expect(await rows.count()).toBe(before);
  await commit(editor);
});

test("PO fix: split button in the editor splits at the caret (touch path, no Alt+Enter)", async ({ page }) => {
  await openOutline(page);
  const editor = await openEditor(page, "3");
  await editor.fill("AlphaBeta");
  await editor.evaluate((el) => { (el as HTMLInputElement).setSelectionRange(5, 5); });
  await page.getByRole("button", { name: "Tách thành hai", exact: true }).click();
  await expect(editor).toBeVisible();
  await expect(editor).toHaveValue("Beta");
  await commit(editor);
  await expect(page.locator(".km-ol")).toContainText("Alpha");
});

test("PO fix: selected branch row shows visible Thu gọn/Mở rộng text", async ({ page }) => {
  await openOutline(page);
  const row = page.locator(".km-ol").locator(`[data-outline-row="3"]`);
  await row.click();
  await expect(page.locator(".km-ol-branchbtn-labelled")).toBeVisible();
  await expect(page.locator(".km-ol-branchbtn-labelled")).toContainText(/Thu gọn|Mở rộng/);
});
