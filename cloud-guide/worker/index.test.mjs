import assert from "node:assert/strict";
import { test } from "node:test";
import worker from "./index.js";

const ORIGIN = "https://kwanmind.vercel.app";
const PAGES_ORIGIN = "https://lyminhtanh.github.io";
const KEY = "test-key";

function envWith(aiRun) {
  return {
    APP_KEY: KEY,
    ALLOWED_ORIGINS: "https://preview.example.com",
    ...(aiRun ? { AI: { run: aiRun } } : {}),
  };
}

function req(path, { method = "GET", origin = ORIGIN, key = KEY, body } = {}) {
  const headers = {};
  if (origin !== null) headers.Origin = origin;
  if (key !== null) headers.Authorization = `Bearer ${key}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  return new Request(`https://worker.dev${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

const goodGuide = {
  question: "Thêm chủ đề con thế nào?",
  lang: "vi",
  passages: [{ id: "add-child", title: "Thêm Chủ đề con", text: "Nhấn Tab để thêm Chủ đề con." }],
};
const goodAi = async () => ({ response: JSON.stringify({ answer: "Nhấn Tab.", used: ["add-child"] }) });

test("origin allowlist runs before bearer: unknown origin + wrong key → 403", async () => {
  const res = await worker.fetch(req("/health", { origin: "https://evil.example.com", key: "wrong" }), envWith(goodAi));
  assert.equal(res.status, 403);
  assert.deepEqual(await res.json(), { error: "origin_not_allowed" });
  const noOrigin = await worker.fetch(req("/health", { origin: null, key: KEY }), envWith(goodAi));
  assert.equal(noOrigin.status, 403);
});

test("GitHub Pages origin passes the origin gate but still needs the right key", async () => {
  const ok = await worker.fetch(req("/health", { origin: PAGES_ORIGIN }), envWith(goodAi));
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get("Access-Control-Allow-Origin"), PAGES_ORIGIN);
  const denied = await worker.fetch(req("/health", { origin: PAGES_ORIGIN, key: "wrong" }), envWith(goodAi));
  assert.equal(denied.status, 401);
  const unknown = await worker.fetch(req("/health", { origin: "https://evil.example.com" }), envWith(goodAi));
  assert.equal(unknown.status, 403);
  assert.deepEqual(await unknown.json(), { error: "origin_not_allowed" });
});

test("allowed origin + wrong key → 401", async () => {
  const res = await worker.fetch(req("/health", { key: "wrong" }), envWith(goodAi));
  assert.equal(res.status, 401);
});

test("/health without AI binding returns empty features", async () => {
  const res = await worker.fetch(req("/health"), envWith(null));
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.deepEqual(body.features, []);
  assert.equal(typeof body.version, "number");
});

test("/health with AI binding advertises ai-guide and echoes CORS origin", async () => {
  const res = await worker.fetch(req("/health"), envWith(goodAi));
  assert.equal(res.status, 200);
  assert.deepEqual((await res.json()).features, ["ai-guide"]);
  assert.equal(res.headers.get("Access-Control-Allow-Origin"), ORIGIN);
});

test("/ai/guide rejects bad payloads with 400", async () => {
  const noPassages = await worker.fetch(
    req("/ai/guide", { method: "POST", body: { question: "q", lang: "vi", passages: [] } }),
    envWith(goodAi),
  );
  assert.equal(noPassages.status, 400);
  const badLang = await worker.fetch(
    req("/ai/guide", { method: "POST", body: { ...goodGuide, lang: "fr" } }),
    envWith(goodAi),
  );
  assert.equal(badLang.status, 400);
  const badId = await worker.fetch(
    req("/ai/guide", {
      method: "POST",
      body: { ...goodGuide, passages: [{ id: "Bad_ID#1", title: "t", text: "x" }] },
    }),
    envWith(goodAi),
  );
  assert.equal(badId.status, 400);
});

test("AI quota error containing 4006 → 429 quota_exhausted", async () => {
  const res = await worker.fetch(
    req("/ai/guide", { method: "POST", body: goodGuide }),
    envWith(async () => {
      throw new Error("Workers AI 4006: daily free allocation used up");
    }),
  );
  assert.equal(res.status, 429);
  assert.deepEqual(await res.json(), { error: "quota_exhausted" });
});

test("answer without a valid used passage → 200 empty answer", async () => {
  const res = await worker.fetch(
    req("/ai/guide", { method: "POST", body: goodGuide }),
    envWith(async () => ({ response: JSON.stringify({ answer: "Một câu trả lời.", used: ["other"] }) })),
  );
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { answer: "", used: [] });
});

test("valid guide answer passes through and overlong answers are capped at 600", async () => {
  const ok = await worker.fetch(req("/ai/guide", { method: "POST", body: goodGuide }), envWith(goodAi));
  assert.equal(ok.status, 200);
  assert.deepEqual(await ok.json(), { answer: "Nhấn Tab.", used: ["add-child"] });
  const long = await worker.fetch(
    req("/ai/guide", { method: "POST", body: goodGuide }),
    envWith(async () => ({ response: JSON.stringify({ answer: "a".repeat(700), used: ["add-child"] }) })),
  );
  const body = await long.json();
  assert.ok(body.answer.length <= 600);
});
