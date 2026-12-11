import { expect, test, type Page } from "@playwright/test";

// ADR 0060: at ≤480px the contextual bar is NOT anchored to the node — it is
// docked directly above the bottom dock (thumb zone) showing Con/Nhánh/
// Ô việc/⋯, and stays put through zoom and pan. Desktop anchoring/flipping
// is covered by the desktop floatbar tests in mindmap.spec.ts.

type BarMeasure = {
  buttons: number;
  allHit: boolean;
  barBottom: number;
  dockTop: number;
  barCenterX: number;
  stageCenterX: number;
  zoom: number;
};

const measureBar = (page: Page): Promise<BarMeasure> =>
  page.evaluate(() => {
    const nodeEl = document.querySelector('[data-node-id="25"]') as HTMLElement;
    const barEl = document.querySelector(".km-floatbar") as HTMLElement;
    const dockEl = document.querySelector(".km-dock") as HTMLElement;
    const stageEl = document.querySelector(".km-stage") as HTMLElement;
    const bar = barEl.getBoundingClientRect();
    const dock = dockEl.getBoundingClientRect();
    const stage = stageEl.getBoundingClientRect();
    const buttons = [...barEl.querySelectorAll<HTMLElement>(":scope > button, :scope .km-popwrap > button")];
    const allHit = buttons.every((b) => {
      const r = b.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return hit?.closest("button") === b;
    });
    return {
      buttons: buttons.length,
      allHit,
      barBottom: bar.bottom,
      dockTop: dock.top,
      barCenterX: bar.left + bar.width / 2,
      stageCenterX: stage.left + stage.width / 2,
      zoom: nodeEl.getBoundingClientRect().width / parseFloat(nodeEl.style.width || "1"),
    };
  });

const expectDocked = (m: BarMeasure, label: string) => {
  expect(m.buttons, `${label}: ADR 0060 mobile bar = Con/Tập trung nhánh/Ô việc/⋯`).toBe(4);
  expect(m.allHit, `${label}: button centres must hit-test on the buttons`).toBe(true);
  expect(m.barBottom, `${label}: bar sits directly above the dock`).toBeLessThanOrEqual(m.dockTop + 1);
  expect(m.barBottom, `${label}: bar hugs the dock (gap <= 24px)`).toBeGreaterThanOrEqual(m.dockTop - 24);
  expect(Math.abs(m.barCenterX - m.stageCenterX), `${label}: bar centred horizontally`).toBeLessThanOrEqual(2);
};

const wheelZoomAtNode = async (page: Page, dy: number) => {
  const centre = await page.evaluate(() => {
    const r = document.querySelector('[data-node-id="25"]')!.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await page.evaluate(
    (a) => {
      document.querySelector(".km-stage")?.dispatchEvent(
        new WheelEvent("wheel", { deltaY: a.d, ctrlKey: true, clientX: a.x, clientY: a.y, bubbles: true, cancelable: true }),
      );
    },
    { d: dy, x: centre.x, y: centre.y },
  );
  await page.waitForTimeout(400);
};

const firePointer = (page: Page, type: string, id: number, x: number, y: number) =>
  page.evaluate(
    (a) => {
      document.querySelector(".km-stage")?.dispatchEvent(
        new PointerEvent(a.t, { pointerId: a.pid, clientX: a.x, clientY: a.y, bubbles: true, pointerType: "touch" }),
      );
    },
    { t: type, pid: id, x, y },
  );

test("ADR 0060: mobile contextual bar stays docked above the dock through zoom-out, zoom-in and pan at 390px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  if (await page.locator(".km-samplechip-close").count()) await page.locator(".km-samplechip-close").click();
  // Sync narrow480 (initial-mount race under the new sample; mq change fixes).
  await page.setViewportSize({ width: 1000, height: 844 });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-node-id="25"]').click();
  await expect(page.locator(".km-floatbar")).toBeVisible();
  await expect(page.locator(".km-floatbar").locator("> button, .km-popwrap > button")).toHaveCount(4);
  await page.waitForTimeout(300);

  const initial = await measureBar(page);
  // Audit B-mobile #3: sample tree is wider than 390px, so first open auto-Fits (zoom < 1).
  expect(initial.zoom).toBeLessThan(1);
  expectDocked(initial, "initial fit zoom");
  const dockedBottom = initial.barBottom;

  await wheelZoomAtNode(page, 600);
  const zoomedOut = await measureBar(page);
  expect(zoomedOut.zoom).toBeLessThan(0.6);
  expectDocked(zoomedOut, "zoomed out");
  expect(Math.abs(zoomedOut.barBottom - dockedBottom), "bar does not follow the zoomed node").toBeLessThanOrEqual(2);

  await wheelZoomAtNode(page, -600);
  await wheelZoomAtNode(page, -300);
  await wheelZoomAtNode(page, -300);
  const zoomedIn = await measureBar(page);
  expect(zoomedIn.zoom).toBeGreaterThan(1.2);
  expectDocked(zoomedIn, "zoomed in");

  const stage = await page.locator(".km-stage").boundingBox();
  if (!stage) throw new Error("stage missing");
  const scrollBefore = await page.locator(".km-stage").evaluate((el) => (el as HTMLElement).scrollLeft);
  const px = stage.x + 120;
  const py = stage.y + 160;
  await firePointer(page, "pointerdown", 77, px, py);
  await firePointer(page, "pointermove", 77, px + 120, py + 30);
  await page.waitForTimeout(300);
  await firePointer(page, "pointerup", 77, px + 120, py + 30);
  await page.waitForTimeout(300);
  const scrollAfter = await page.locator(".km-stage").evaluate((el) => (el as HTMLElement).scrollLeft);
  expect(Math.abs(scrollAfter - scrollBefore)).toBeGreaterThan(20);

  const panned = await measureBar(page);
  expectDocked(panned, "after pan");
  expect(Math.abs(panned.barBottom - dockedBottom), "bar stays docked after pan").toBeLessThanOrEqual(2);
});

test("ADR 0060: mobile bar has no node anchoring to flip — docked position is identical for a right-edge topic at every zoom", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  if (await page.locator(".km-samplechip-close").count()) await page.locator(".km-samplechip-close").click();
  // Sync narrow480 (initial-mount race under the new sample; mq change fixes).
  await page.setViewportSize({ width: 1000, height: 844 });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-node-id="25"]').click();
  await expect(page.locator(".km-floatbar")).toBeVisible();
  await expect(page.locator(".km-floatbar").locator("> button, .km-popwrap > button")).toHaveCount(4);
  await page.waitForTimeout(300);

  const atOne = await measureBar(page);
  // Audit B-mobile #3: first-open Fit zoom (< 1) at 390px.
  expect(atOne.zoom).toBeLessThan(1);
  expectDocked(atOne, "right-edge fit zoom");

  await wheelZoomAtNode(page, 600);
  const zoomedOut = await measureBar(page);
  expect(zoomedOut.zoom).toBeLessThan(0.6);
  expectDocked(zoomedOut, "right-edge zoomed out");
  expect(Math.abs(zoomedOut.barBottom - atOne.barBottom)).toBeLessThanOrEqual(2);

  await wheelZoomAtNode(page, -600);
  await wheelZoomAtNode(page, -300);
  await wheelZoomAtNode(page, -300);
  const zoomedIn = await measureBar(page);
  expect(zoomedIn.zoom).toBeGreaterThan(1.2);
  expectDocked(zoomedIn, "right-edge zoomed in");
  expect(Math.abs(zoomedIn.barBottom - atOne.barBottom)).toBeLessThanOrEqual(2);
});
