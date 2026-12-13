import { expect, test } from "@playwright/test";

// Present mode goes fullscreen on the stage element alone, outside <main>'s
// preset-coloured background. The stage must paint the selected preset's
// canvas tone itself (--stage-bg), or light presets (Toy room) present on the
// browser's black fullscreen backdrop while dark presets only look right by
// coincidence. Both directions are locked here.

const CASES = [
  { preset: "toy-room", rgb: "rgb(169, 212, 245)" }, // #a9d4f5, light
  { preset: "lantern-night", rgb: "rgb(28, 22, 38)" }, // #1c1626, dark
] as const;

for (const { preset, rgb } of CASES) {
  test(`presentation stage background follows preset tone: ${preset}`, async ({ page }) => {
    await page.addInitScript((id) => {
      localStorage.setItem("kwanmind.canvasStyles.v1", JSON.stringify({ v: 1, selected: id, styles: [] }));
    }, preset);
    await page.goto("/");
    await page.locator(".km-stage").waitFor();
    await page.locator("header").getByRole("button", { name: "Trình bày", exact: true }).click();
    await expect(page.locator(".km-present-bar")).toBeVisible();
    await expect(page.locator(".km-stage")).toHaveAttribute("data-present", "on");
    const probe = await page.evaluate(() => {
      const stage = document.querySelector(".km-stage") as HTMLElement;
      return {
        stageBg: getComputedStyle(stage).backgroundColor,
        stageVar: getComputedStyle(stage).getPropertyValue("--stage-bg").trim(),
        presetAttr: stage.getAttribute("data-s"),
        storedPreset: (JSON.parse(localStorage.getItem("kwanmind.canvasStyles.v1") ?? "{}") as { selected?: string }).selected,
      };
    });
    expect(probe.stageBg, `${preset} stage paints its canvas colour while presenting`).toBe(rgb);
    expect(probe.presetAttr).toBe(preset);
    // Exiting presentation must not change the user's preset choice.
    await page.locator(".km-present-exit").click();
    await expect(page.locator(".km-present-bar")).toHaveCount(0);
    const after = await page.evaluate(() =>
      (JSON.parse(localStorage.getItem("kwanmind.canvasStyles.v1") ?? "{}") as { selected?: string }).selected,
    );
    expect(after).toBe(preset);
  });
}
