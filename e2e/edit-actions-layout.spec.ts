import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
});

async function expectActionsInsideNode(page: Page, label: string) {
  await page.goto("/");
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();
  // First-load Fit at 360px can land the node under the onboarding card /
  // sample chip; dismiss those overlays and wait for the stage to settle.
  await expect(page.locator(".km-stage")).toBeVisible();
  const card = page.getByTestId("onboarding-card");
  await card.waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
  for (let i = 0; i < 6 && (await card.isVisible().catch(() => false)); i++) {
    await page.getByTestId("onboarding-close").click();
    await card.waitFor({ state: "hidden", timeout: 2000 }).catch(() => {});
  }
  const chipClose = page.locator(".km-samplechip-close");
  if (await chipClose.isVisible().catch(() => false)) await chipClose.click();
  const node = page.locator('[data-node-id="2"]');
  await expect(node).toBeVisible();
  await node.evaluate((el) => el.scrollIntoView({ block: "center", inline: "center" }));
  await node.dblclick();
  const editingNode = page.locator(".km-node.editing");
  await expect(editingNode).toBeVisible();
  await expect(page.locator(".km-node .edit")).toBeVisible();
  const actions = page.locator(".km-node.editing .km-edit-actions");
  await expect(actions).toBeVisible();
  const nb = await editingNode.boundingBox();
  const ab = await actions.boundingBox();
  expect(nb, `${label}: editing node box`).toBeTruthy();
  expect(ab, `${label}: actions box`).toBeTruthy();
  const tol = 2;
  expect(ab!.x, `${label}: actions left inside node`).toBeGreaterThanOrEqual(nb!.x - tol);
  expect(ab!.y, `${label}: actions top inside node`).toBeGreaterThanOrEqual(nb!.y - tol);
  expect(ab!.x + ab!.width, `${label}: actions right inside node`).toBeLessThanOrEqual(nb!.x + nb!.width + tol);
  expect(ab!.y + ab!.height, `${label}: actions bottom inside node`).toBeLessThanOrEqual(nb!.y + nb!.height + tol);
  // No overlap with neighbouring topic nodes (page coords, canvas-scaled).
  const overlaps = await page.locator(".km-node:not(.editing)").evaluateAll((els: unknown[], edit: {x:number;y:number;width:number;height:number}) => {
    const hit = (a: {x:number;y:number;width:number;height:number}, b: {x:number;y:number;width:number;height:number}) => a.x < b.x + b.width - 1 && b.x < a.x + a.width - 1 && a.y < b.y + b.height - 1 && b.y < a.y + a.height - 1;
    const out = [];
    for (const el of els as Element[]) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && hit(r, edit)) out.push(el.getAttribute("data-node-id"));
    }
    return out;
  }, nb!);
  expect(overlaps, `${label}: editing node overlaps neighbours ${overlaps}`).toEqual([]);
}

test("edit actions stay inside the editing node — desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await expectActionsInsideNode(page, "desktop");
});

test("edit actions stay inside the editing node — 360px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await expectActionsInsideNode(page, "360px");
});
