import { expect, test, type Page } from "@playwright/test";

// KM25: the floatbar (+/⋯) of the selected topic must stay anchored to the
// topic's visible edge through zoom and pan at mobile width. It renders
// outside the scale(zoom) world, so its left/top are outer-canvas pixels
// (world coords * zoom); PR #48's unscaled coords detached it at zoom != 1.

type AnchorMeasure = {
  side: "right" | "left" | "detached";
  gap: number;
  verticalOverlap: boolean;
  buttons: number;
  allHit: boolean;
  barInStage: boolean;
  zoom: number;
};

const measureAnchor = (page: Page): Promise<AnchorMeasure> =>
  page.evaluate(() => {
    const nodeEl = document.querySelector('[data-node-id="11"]') as HTMLElement;
    const barEl = document.querySelector(".km-floatbar") as HTMLElement;
    const stageEl = document.querySelector(".km-stage") as HTMLElement;
    const node = nodeEl.getBoundingClientRect();
    const bar = barEl.getBoundingClientRect();
    const stage = stageEl.getBoundingClientRect();
    const rightGap = bar.left - node.right;
    const leftGap = node.left - bar.right;
    const buttons = [...barEl.querySelectorAll<HTMLElement>(":scope > button, :scope .km-popwrap > button")];
    const allHit = buttons.every((b) => {
      const r = b.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return hit?.closest("button") === b;
    });
    return {
      side: rightGap >= leftGap ? "right" : "left",
      gap: Math.max(rightGap, leftGap),
      verticalOverlap: bar.top < node.bottom && bar.bottom > node.top,
      buttons: buttons.length,
      allHit,
      barInStage:
        bar.left >= stage.left - 1 && bar.right <= stage.right + 1 && bar.top >= stage.top - 1 && bar.bottom <= stage.bottom + 1,
      zoom: node.width / parseFloat(nodeEl.style.width || "1"),
    };
  });

const expectAnchored = (m: AnchorMeasure, label: string) => {
  expect(m.buttons, `${label}: ≤480px floatbar keeps exactly + and ⋯`).toBe(2);
  expect(m.side, `${label}: bar detached from both edges (gap ${m.gap})`).not.toBe("detached");
  expect(m.gap, `${label}: gap to anchored edge must stay within 20px`).toBeGreaterThanOrEqual(-2);
  expect(m.gap, `${label}: gap to anchored edge must stay within 20px`).toBeLessThanOrEqual(20);
  expect(m.verticalOverlap, `${label}: bar must overlap the topic vertically`).toBe(true);
  expect(m.allHit, `${label}: button centres must hit-test on the buttons`).toBe(true);
};

const wheelZoomAtNode = async (page: Page, dy: number) => {
  const centre = await page.evaluate(() => {
    const r = document.querySelector('[data-node-id="11"]')!.getBoundingClientRect();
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

test("floatbar adheres to the selected topic through zoom-out, zoom-in and pan at 390px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator('[data-node-id="11"]').click();
  await expect(page.locator(".km-floatbar")).toBeVisible();
  await page.waitForTimeout(300);

  const initial = await measureAnchor(page);
  expect(Math.abs(initial.zoom - 1)).toBeLessThan(0.02);
  expectAnchored(initial, "initial zoom 1.0");

  // Zoom out anchored on the topic: the bar must follow the topic's edge,
  // not stay at its unscaled world position.
  await wheelZoomAtNode(page, 600);
  const zoomedOut = await measureAnchor(page);
  expect(zoomedOut.zoom).toBeLessThan(0.6);
  expectAnchored(zoomedOut, "zoomed out");

  // Zoom back in past 1.0.
  await wheelZoomAtNode(page, -600);
  await wheelZoomAtNode(page, -300);
  const zoomedIn = await measureAnchor(page);
  expect(zoomedIn.zoom).toBeGreaterThan(1.2);
  expectAnchored(zoomedIn, "zoomed in");

  // Pan (drag empty stage right/down): the topic moves on screen and the
  // bar must stay glued to it, hit-testable, inside the stage viewport.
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

  const panned = await measureAnchor(page);
  expectAnchored(panned, "after pan");
  expect(panned.barInStage, "after pan: bar stays inside the stage viewport").toBe(true);
  await page.screenshot({ path: "/tmp/km25-floatbar-zoom-after.png" });
});

test("floatbar flips left of a right-edge topic at zoom 1.0 and at other zooms", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  // Node 11 (Greedy decoding) is the deep right-edge leaf of the sample map.
  await page.locator('[data-node-id="11"]').click();
  await expect(page.locator(".km-floatbar")).toBeVisible();
  await page.waitForTimeout(300);

  const atOne = await measureAnchor(page);
  expect(Math.abs(atOne.zoom - 1)).toBeLessThan(0.02);
  expect(atOne.side, "zoom 1.0: bar flips left of the right-edge topic").toBe("left");
  expectAnchored(atOne, "right-edge zoom 1.0");

  await wheelZoomAtNode(page, 600);
  const zoomedOut = await measureAnchor(page);
  expect(zoomedOut.zoom).toBeLessThan(0.6);
  expect(zoomedOut.side, "zoomed out: bar still flips left").toBe("left");
  expectAnchored(zoomedOut, "right-edge zoomed out");

  await wheelZoomAtNode(page, -600);
  await wheelZoomAtNode(page, -300);
  const zoomedIn = await measureAnchor(page);
  expect(zoomedIn.zoom).toBeGreaterThan(1.2);
  expect(zoomedIn.side, "zoomed in: bar still flips left").toBe("left");
  expectAnchored(zoomedIn, "right-edge zoomed in");
});
