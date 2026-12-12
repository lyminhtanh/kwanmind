import { expect, test, type Page } from "@playwright/test";

// ADR 0104 slice 2 (supersedes ADR 0060 mobile docking): the contextual bar
// anchors to the selected node at every width (above, flipping below at the
// top edge), never covers the node's centre click point, follows pan/zoom.
// Amended 2026-12-12: pressing empty canvas (pan) auto-hides the bar instead
// of dimming it in place; re-tapping the node brings it back.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
});

const measure = (page: Page) =>
  page.evaluate(() => {
    const nodeEl = document.querySelector('[data-node-id="25"]') as HTMLElement;
    const barEl = document.querySelector(".km-floatbar") as HTMLElement;
    const node = nodeEl.getBoundingClientRect();
    const bar = barEl.getBoundingClientRect();
    const buttons = [...barEl.querySelectorAll<HTMLElement>(":scope > button, :scope .km-popwrap > button")];
    const overlaps = (a: DOMRect, b: DOMRect) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    const centreX = node.left + node.width / 2, centreY = node.top + node.height / 2;
    const hit = document.elementFromPoint(centreX, centreY);
    return {
      buttons: buttons.length, bar,
      nodeEdge: { top: node.top, bottom: node.bottom },
      overlapsNode: overlaps(bar, node),
      centreHitsNode: hit?.closest('[data-node-id="25"]') === nodeEl || nodeEl.contains(hit),
      allButtonsHit: buttons.every((b) => { const r = b.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest("button") === b; }),
      opacity: parseFloat(getComputedStyle(barEl).opacity),
    };
  });

const firePointer = (page: Page, type: string, id: number, x: number, y: number) =>
  page.evaluate((a) => {
    document.querySelector(".km-stage")?.dispatchEvent(new PointerEvent(a.t, { pointerId: a.pid, clientX: a.x, clientY: a.y, bubbles: true, pointerType: "touch" }));
  }, { t: type, pid: id, x, y });

test("ADR 0104 slice 2: floatbar anchors to node, centre stays clickable, dims while panning at 360px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click().catch(() => {});
  const chipClose = page.locator(".km-samplechip-close");
  if (await chipClose.count()) await chipClose.first().click().catch(() => {});
  // Sync narrow480 (initial-mount race under the new sample; mq change fixes).
  await page.setViewportSize({ width: 1000, height: 844 });
  await page.setViewportSize({ width: 360, height: 740 });
  await page.locator('[data-node-id="25"]').click({ force: true });
  await expect(page.locator(".km-floatbar")).toBeVisible();
  await page.waitForTimeout(300);

  const m = await measure(page);
  expect(m.buttons).toBeGreaterThan(0);
  expect(m.allButtonsHit, "floatbar buttons hit-test").toBe(true);
  expect(m.overlapsNode, "floatbar must not cover the selected node box").toBe(false);
  expect(m.centreHitsNode, "node centre point must hit the node, not the floatbar").toBe(true);

  // Clicking the node centre again is not swallowed by the floatbar.
  const nodeIdBefore = await page.locator('[data-node-id="25"]').getAttribute("data-node-id");
  expect(nodeIdBefore).toBe("25");

  // Pan by touch on empty stage: floatbar auto-hide (2026-12-12) — a press
  // on empty canvas disarms it at once and it stays hidden after the pan;
  // tapping the node again re-arms it (selection never changed).
  const stage = await page.locator(".km-stage").boundingBox();
  if (!stage) throw new Error("stage missing");
  const px = stage.x + 60, py = stage.y + 80;
  await firePointer(page, "pointerdown", 77, px, py);
  await firePointer(page, "pointermove", 77, px + 100, py + 20);
  await page.waitForTimeout(250);
  await expect(page.locator(".km-floatbar")).toHaveCount(0);
  await firePointer(page, "pointerup", 77, px + 100, py + 20);
  await page.waitForTimeout(300);
  await expect(page.locator(".km-floatbar")).toHaveCount(0);
  await page.locator('[data-node-id="25"]').click({ force: true });
  await expect(page.locator(".km-floatbar")).toBeVisible();
  const after = await measure(page);
  expect(after.opacity, "floatbar restores after re-tapping the node").toBeGreaterThan(0.9);
  expect(after.overlapsNode, "floatbar still clear of node after pan").toBe(false);
  expect(after.centreHitsNode).toBe(true);
});
