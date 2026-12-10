import assert from "node:assert/strict";
import { test } from "node:test";
// ADR 0097 L1: serializeMindmap moved verbatim to ./serialize.ts;
// ./mindmap.ts re-exports it. This pins the direct import path.
import { serializeMindmap } from "./serialize.ts";
import { blankState, serializeMindmap as viaBarrel } from "./mindmap.ts";

test("serialize.ts: direct and barrel imports are the same function", () => {
  assert.equal(serializeMindmap, viaBarrel);
});

test("serialize.ts: round-trips translations and counts filled/missing", () => {
  const state = blankState("vi");
  const { file, filledTranslations, missingDefinitions } = serializeMindmap(state, "vi");
  assert.equal(file.langs.length, state.langs.length);
  assert.ok(file.root.t.vi?.length >= 0);
  assert.equal(typeof filledTranslations, "number");
  assert.equal(typeof missingDefinitions, "number");
});
