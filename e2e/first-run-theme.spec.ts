import { expect, test } from "@playwright/test";

// First run (nothing stored in localStorage): the default stylesheet tone
// must match the effective System theme, and the header map title must stay
// readable on the header's own chrome background in every combination.

test.describe("first run, OS dark", () => {
  test.use({ colorScheme: "dark" });

  test("dark preset by default, readable title, visible node", async ({ page }) => {
    await page.goto("/");
    const stage = page.locator("[data-km-stage]");
    await expect(stage).toHaveAttribute("data-s", "night");
    const title = page.locator("header").getByTestId("topbar-mapname");
    await expect(title).toBeVisible();
    await expect(title).not.toBeEmpty();
    // Header carries its own dark chrome background; title text is light on it.
    const probe = await page.evaluate(() => {
      const header = document.querySelector(".km-top")!;
      const name = document.querySelector('[data-testid="topbar-mapname"]')!;
      return {
        headerBg: getComputedStyle(header).backgroundColor,
        titleColor: getComputedStyle(name).color,
        stageBg: getComputedStyle(document.querySelector("[data-km-stage]")!).getPropertyValue("--stage-bg").trim(),
      };
    });
    expect(probe.headerBg).toBe("rgb(10, 10, 10)");
    expect(probe.titleColor).toBe("rgb(245, 245, 244)");
    expect(probe.stageBg).toBeTruthy();
    await expect(page.locator(".km-node").first()).toBeVisible();
  });
});

test.describe("first run, OS light", () => {
  test.use({ colorScheme: "light" });

  test("light preset by default, readable title, visible node", async ({ page }) => {
    await page.goto("/");
    const stage = page.locator("[data-km-stage]");
    await expect(stage).toHaveAttribute("data-s", "bright-white");
    const title = page.locator("header").getByTestId("topbar-mapname");
    await expect(title).toBeVisible();
    const probe = await page.evaluate(() => {
      const header = document.querySelector(".km-top")!;
      const name = document.querySelector('[data-testid="topbar-mapname"]')!;
      return {
        headerBg: getComputedStyle(header).backgroundColor,
        titleColor: getComputedStyle(name).color,
      };
    });
    expect(probe.headerBg).toBe("rgb(255, 255, 255)");
    expect(probe.titleColor).toBe("rgb(11, 11, 11)");
    await expect(page.locator(".km-node").first()).toBeVisible();
  });
});
