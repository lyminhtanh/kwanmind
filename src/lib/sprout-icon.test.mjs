import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

function lum(hex) {
  const parts = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const f = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * f(parts[0]) + 0.7152 * f(parts[1]) + 0.0722 * f(parts[2]);
}
function ratio(a, b) {
  const l1 = lum(a);
  const l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const iconSvg = readFileSync(new URL("../../public/icon.svg", import.meta.url), "utf8");
const tokensCss = readFileSync(new URL("../app/tokens.css", import.meta.url), "utf8");

test("sprout mark mint meets 3:1 on the app tile and on the dark app background", () => {
  const tile = iconSvg.match(/#[0-9a-fA-F]{6}/)?.[0] ?? "";
  // First hex in icon.svg is the tile background rect.
  const mint = tokensCss.match(/--c-mint-600:\s*(#[0-9a-fA-F]{6})/)?.[1] ?? "";
  const mintDark = tokensCss.match(/--c-mint-accent-dark:\s*(#[0-9a-fA-F]{6})/)?.[1] ?? "";
  assert.ok(tile && mint && mintDark, "tile and mint tokens found");
  assert.ok(ratio(mint, tile) >= 3, `mint on tile ${ratio(mint, tile)}`);
  assert.ok(ratio(mintDark, "#0a0a0a") >= 3, `dark mint on dark bg ${ratio(mintDark, "#0a0a0a")}`);
});

test("public icon.svg is the sprout tile mark, not the retired unicorn", () => {
  assert.ok(iconSvg.includes('fill="#F2FBF8"') || iconSvg.includes('fill="#f2fbf8"'));
  assert.ok(!/unicorn/i.test(iconSvg));
});
