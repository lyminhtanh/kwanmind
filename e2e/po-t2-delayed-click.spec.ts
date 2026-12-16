import { devices, expect, test } from "@playwright/test";

// PO-T2 (reaudit2 follow-up): a DELAYED synthesized click (~400ms after the
// double-tap opens the centred edit modal, simulating slow click dispatch)
// must not close the editor. Before the patch the click lands on a modal
// button: textarea blur with a button relatedTarget finished the edit (and
// the click itself activated the button). After the patch the opening
// pointerdown preventDefault kills the ghost click at source, the scrim
// swallow covers delayed clicks inside the shared suppressUntil window,
// and NodeEditField's blur guard keys off that same deadline.
test.setTimeout(120_000);

async function nodeCenter(page: import("@playwright/test").Page) {
  const pts = await page.locator(".km-node").evaluateAll((els) =>
    els
      .map((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })
      .filter((b) => b.w > 15 && b.x + b.w > 40 && b.y + b.h > 100 && b.y < 700)
      .map((b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })),
  );
  return pts[0] ?? null;
}

test("PO-T2: delayed synthesized click at +400ms does not flash-close the edit modal (5 runs)", async ({ browser }) => {
  const ctx = await browser.newContext({ ...devices["Pixel 7"], locale: "vi-VN" });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
    sessionStorage.setItem("seeded-welcome-seen", "1");
    const ids = ["child", "auto", "topdown", "balanced", "radial", "free", "edit", "crosslink", "outline", "level", "lock", "longpress", "doubletap", "grip"];
    localStorage.setItem("kwanmind.hints.v1", JSON.stringify(Object.fromEntries(ids.map((id) => [id, { n: 99, off: true }]))));
  });
  await page.goto("/");
  await expect.poll(() => page.evaluate(() => window.matchMedia("(pointer: coarse)").matches)).toBe(true);
  await page.waitForTimeout(2000);

  for (let run = 0; run < 5; run++) {
    const c = await nodeCenter(page);
    expect(c, `run ${run}: a node is visible to tap`).not.toBeNull();
    await page.touchscreen.tap(c!.x, c!.y);
    const c2 = await nodeCenter(page);
    await page.touchscreen.tap(c2?.x ?? c!.x, c2?.y ?? c!.y);
    const modal = page.locator(".km-editmodal");
    await expect(modal, `run ${run}: modal opens`).toBeVisible({ timeout: 8000 });
    await expect(page.locator(".km-editmodal textarea")).toBeFocused({ timeout: 3000 });

    // Delayed synthesized click, ~400ms after open: focus shifts to the
    // Done button (textarea blur, relatedTarget = button) and a trusted
    // click is dispatched on it — no pointerdown precedes it (ghost click).
    await page.waitForTimeout(400);
    await page.evaluate(() => {
      const done = document.querySelector(".km-edit-btn-done") as HTMLElement | null;
      done?.focus();
      done?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    });
    await page.waitForTimeout(300);
    await expect(modal, `run ${run}: modal stays open after delayed click`).toBeVisible();
    await expect(page.locator(".km-editmodal textarea"), `run ${run}: input refocused`).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(modal).toHaveCount(0);
    await page.waitForTimeout(300);
  }

  // A deliberate Done tap after the suppress window still finishes.
  const c = await nodeCenter(page);
  await page.touchscreen.tap(c!.x, c!.y);
  const c2 = await nodeCenter(page);
  await page.touchscreen.tap(c2?.x ?? c!.x, c2?.y ?? c!.y);
  await expect(page.locator(".km-editmodal")).toBeVisible({ timeout: 8000 });
  await page.waitForTimeout(1000);
  await page.locator(".km-edit-btn-done").tap();
  await expect(page.locator(".km-editmodal")).toHaveCount(0);
  await ctx.close();
});
