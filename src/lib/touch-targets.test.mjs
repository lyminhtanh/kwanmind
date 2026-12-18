import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
test("node min touch height 44px (48px easy-read)", () => {
  assert.match(css, /\.km-node \{[^}]*min-height: 44px/);
  assert.match(css, /html\.easy-read \.km-node \{ min-height: 48px/);
});
test("checkbox and link icon hit areas >=44px via transparent ::after, icon glyph unchanged", () => {
  assert.match(css, /\.km-node input\[type="checkbox"\]::after \{[^}]*44px/);
  assert.match(css, /\.km-node a\.km-nodeicon::after \{[^}]*width: 44px; height: 44px/);
  assert.match(css, /\.km-ol a\.km-nodeicon::after \{[^}]*width: 44px/);
});
