import { expect, test } from "@playwright/test";

// ADR 0104 slice 4: visual hierarchy by level + deeper selection anchor,
// token-only. At 360px: root font > branch font > leaf font, radius
// root >= branch(node) >= leaf, selected node carries the --focus ring +
// --shadow-node-selected (box-shadow differs from an unselected node).

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded-welcome-seen")) {
      localStorage.setItem("kwanmind.recentChanges.seen.v1", JSON.stringify({ stamp: "1.4.1" }));
      localStorage.setItem("kwanmind.welcome.v1", JSON.stringify({ seen: "dismissed", at: "test" }));
      sessionStorage.setItem("seeded-welcome-seen", "1");
    }
  });
});

test("ADR 0104 slice 4: 360px level hierarchy and selected anchor", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Bản đồ", exact: true }).click();

  const levels = page.locator(".km-node[data-node-role]");
  await expect.poll(async () => levels.count(), { timeout: 20000 }).toBeGreaterThanOrEqual(3);

  const m = await levels.evaluateAll((els) =>
    els.map((el) => {
      const cs = getComputedStyle(el);
      return {
        role: el.getAttribute("data-node-role"),
        fontSize: parseFloat(cs.fontSize),
        radius: parseFloat(cs.borderTopLeftRadius) || 0,
        shadow: cs.boxShadow,
        cls: el.className,
      };
    }),
  );
  const byRole = (r: string) => m.filter((x) => x.role === r);
  const root = byRole("root")[0];
  const branch = byRole("branch")[0];
  const leaf = byRole("leaf")[0];
  expect(root, "a root node").toBeTruthy();
  expect(branch, "a branch node").toBeTruthy();
  expect(leaf, "a leaf node").toBeTruthy();
  expect(root.fontSize).toBeGreaterThan(branch.fontSize);
  expect(branch.fontSize).toBeGreaterThan(leaf.fontSize);
  expect(root.radius).toBeGreaterThanOrEqual(18);
  expect(leaf.radius).toBeLessThanOrEqual(12);
  expect(branch.radius).toBeGreaterThanOrEqual(leaf.radius);

  // Select a branch node via real tap centre; its shadow must deepen (selected
  // anchor) while staying distinct from an unselected sibling.
  // Dispatch at the node centre (same pattern as slice 1): a real tap can be
  // intercepted at 360px by floatbar/minimap chrome over the branch node.
  await expect.poll(
    async () =>
      page.evaluate(() => {
        const el = document.querySelector('.km-node[data-node-role="branch"]');
        if (!el) return false;
        const r = el.getBoundingClientRect();
        if (r.width === 0) return false;
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        el.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 92, clientX: cx, clientY: cy, bubbles: true, pointerType: "touch" }));
        el.dispatchEvent(new PointerEvent("pointerup", { pointerId: 92, clientX: cx, clientY: cy, bubbles: true, pointerType: "touch" }));
        return el.classList.contains("sel");
      }),
    { timeout: 15000, intervals: [500] },
  ).toBe(true);
  const pair = await page.locator(".km-node[data-node-role]").evaluateAll((els) => {
    const sel = els.find((e) => e.classList.contains("sel"));
    const plain = els.find((e) => !e.classList.contains("sel") && e.getAttribute("data-node-role") === "branch");
    return { sel: sel ? getComputedStyle(sel).boxShadow : "", plain: plain ? getComputedStyle(plain).boxShadow : "" };
  });
  expect(pair.sel).not.toBe("");
  expect(pair.sel).not.toBe(pair.plain);
});
