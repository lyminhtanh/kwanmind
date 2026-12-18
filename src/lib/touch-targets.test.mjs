import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
test("node min touch height uses the 48px control token in every mode", () => {
  assert.match(css, /\.km-node \{[^}]*min-height: var\(--control-min\)/);
  assert.match(css, /@media \(max-width: 899px\) \{ \.km-node \{ min-height: var\(--control-min\); \} \}/);
});
test("checkbox, link icon and collapse hit areas use the control token and counter-scale on canvas", () => {
  assert.match(css, /\.km-node input\[type="checkbox"\]::after \{[^}]*var\(--control-min\)/);
  assert.match(css, /\.km-node a\.km-nodeicon::after \{[^}]*width: var\(--control-min\); height: var\(--control-min\)/);
  assert.match(css, /\.km-ol a\.km-nodeicon::after \{[^}]*width: var\(--control-min\)/);
  assert.match(css, /\.km-node \.cb \{[^}]*--km-cb-target: calc\(var\(--control-min\) \* var\(--km-inv-zoom, 1\)\)/);
});
