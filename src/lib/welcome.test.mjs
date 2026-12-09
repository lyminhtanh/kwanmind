import { test } from "node:test";
import assert from "node:assert/strict";
import { parseWelcomeState, serializeWelcomeState, welcomeIsSeen, WELCOME_KEY } from "./welcome.ts";

test("welcome key is device-local and separate from per-map hints", () => {
  assert.equal(WELCOME_KEY, "kwanmind.welcome.v1");
});

test("absent or corrupt state means not seen yet", () => {
  assert.equal(welcomeIsSeen(null), false);
  assert.equal(welcomeIsSeen("not json"), false);
  assert.equal(welcomeIsSeen('{"seen":"maybe","at":"x"}'), false);
  assert.equal(welcomeIsSeen('{"at":"x"}'), false);
});

test("dismissed and acted both count as seen (never nag again)", () => {
  assert.deepEqual(parseWelcomeState(serializeWelcomeState("dismissed", "2026-12-09T00:00:00Z")), {
    seen: "dismissed",
    at: "2026-12-09T00:00:00Z",
  });
  assert.equal(welcomeIsSeen(serializeWelcomeState("acted", "2026-12-09T00:00:00Z")), true);
});

test("missing timestamp is tolerated, round-trip keeps shape", () => {
  assert.deepEqual(parseWelcomeState('{"seen":"acted"}'), { seen: "acted", at: "" });
});
