import assert from "node:assert/strict";
import { test } from "node:test";
import { validateGuideAnswer, passagesForModel } from "./ai-guide-core.ts";
import { askGuideModel } from "./ai-guide.ts";

const sent = ["add-child", "edit-name"];

test("validateGuideAnswer accepts a grounded answer and dedupes used", () => {
  assert.deepEqual(validateGuideAnswer({ answer: "Nhấn Tab.", used: ["add-child", "add-child"] }, sent), {
    answer: "Nhấn Tab.",
    used: ["add-child"],
  });
});

test("validateGuideAnswer rejects >600 chars, unknown used ids, and empty answers", () => {
  assert.equal(validateGuideAnswer({ answer: "a".repeat(601), used: ["add-child"] }, sent), null);
  assert.equal(validateGuideAnswer({ answer: "ok", used: ["other"] }, sent), null);
  assert.equal(validateGuideAnswer({ answer: "ok", used: [] }, sent), null);
  assert.equal(validateGuideAnswer({ answer: "  ", used: ["add-child"] }, sent), null);
  assert.equal(validateGuideAnswer(null, sent), null);
  assert.equal(validateGuideAnswer("text", sent), null);
});

test("passagesForModel caps count and field lengths", () => {
  const many = Array.from({ length: 5 }, (_, i) => ({
    id: `p${i}`,
    title: "t".repeat(200),
    text: "x".repeat(900),
  }));
  const out = passagesForModel(many);
  assert.equal(out.length, 3);
  assert.ok(out.every((p) => p.title.length <= 120 && p.text.length <= 800));
});

test("askGuideModel sends exactly {question, passages, lang} and returns a validated answer", async () => {
  const bodies = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, init) => {
    bodies.push(JSON.parse(init.body));
    return { ok: true, json: async () => ({ answer: "Nhấn Tab.", used: ["add-child"] }) };
  };
  try {
    const result = await askGuideModel(
      "thêm chủ đề con",
      [{ id: "add-child", title: "Thêm Chủ đề con", text: "Nhấn Tab." }],
      "vi",
      { url: "https://worker.example.dev", key: "k" },
    );
    assert.deepEqual(result, { answer: "Nhấn Tab.", used: ["add-child"] });
    assert.deepEqual(Object.keys(bodies[0]).sort(), ["lang", "passages", "question"]);
    assert.equal(bodies[0].lang, "vi");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("askGuideModel returns null silently on 429, network failure, and timeout", async () => {
  const passages = [{ id: "add-child", title: "t", text: "x" }];
  const cfg = { url: "https://worker.example.dev", key: "k" };
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => ({ ok: false, status: 429, json: async () => ({}) });
    assert.equal(await askGuideModel("q", passages, "en", cfg), null);
    globalThis.fetch = async () => {
      throw new Error("network down");
    };
    assert.equal(await askGuideModel("q", passages, "en", cfg), null);
    globalThis.fetch = (_url, init) =>
      new Promise((_resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("aborted")), 30);
        init.signal.addEventListener("abort", () => {
          clearTimeout(timer);
          reject(new Error("aborted"));
        });
      });
    assert.equal(await askGuideModel("q", passages, "en", cfg, 20), null);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
