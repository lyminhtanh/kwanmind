import assert from "node:assert/strict";
import { test } from "node:test";
import { blankState, libraryFromMap, mapTitle, sampleLibrary, sampleState, SAMPLE_FILE } from "./sample.ts";
import { blankState as viaMindmap, sampleState as sampleViaMindmap } from "./mindmap.ts";

test("sample.ts: blankState is one root topic in the given language", () => {
  const state = blankState("vi");
  assert.equal(state.nodes.length, 1);
  assert.equal(state.nodes[0].id, 1);
  assert.equal(state.nodes[0].text.vi, "Ý mới");
  assert.deepEqual(state.langs, ["vi"]);
  assert.equal(state.nextId, 2);
});

test("sample.ts: mapTitle prefers title, then root text, then fallback", () => {
  assert.equal(mapTitle(sampleState()), "Vietnam Through Its Three Regions");
  assert.equal(mapTitle(blankState("vi")), "Ý mới");
  const empty = { ...blankState("vi"), nodes: [], title: {}, langs: [] };
  assert.equal(mapTitle(empty), "Chưa đặt tên");
  assert.equal(mapTitle(empty, "FB"), "FB");
});

test("sample.ts: libraryFromMap and sampleLibrary wrap a single-entry library", () => {
  const lib = libraryFromMap("a", 100, sampleState());
  assert.equal(lib.entries[0].name, "Vietnam Through Its Three Regions");
  assert.equal(lib.activeId, "a");
  assert.deepEqual(lib.folders, []);
  const sample = sampleLibrary("s", 0);
  assert.equal(sample.entries[0].id, "s");
  assert.equal(sample.entries[0].updatedAt, 0);
  assert.equal(sample.entries[0].state.nodes.length > 10, true);
});

test("sample.ts: SAMPLE_FILE is the bundled demo and mindmap re-exports match", () => {
  assert.equal(SAMPLE_FILE.title.en, "Vietnam Through Its Three Regions");
  assert.deepEqual(sampleState().langs, ["en", "vi"]);
  assert.equal(viaMindmap, blankState);
  assert.equal(sampleViaMindmap, sampleState);
});

test("sample.ts: ADR 0103 Vietnam sample — 28 topics, region colors/icons, vi defs everywhere", () => {
  const state = sampleState();
  assert.equal(state.nodes.length, 28);
  const byVi = (name) => state.nodes.find((n) => n.text.vi === name);
  assert.equal(byVi("Việt Nam ba miền").text.en, "Vietnam Through Its Three Regions");
  const regions = [["Miền Bắc", "horn"], ["Miền Trung", "lavender"], ["Miền Nam", "blush"]];
  for (const [name, col] of regions) {
    assert.equal(byVi(name).color, col);
    assert.equal(byVi(name).icon, "flag");
    assert.equal(byVi(name).text.en.length > 0, true);
  }
  for (const n of state.nodes) {
    assert.equal(typeof n.def.vi, "string", n.text.vi);
    assert.equal(n.def.vi.length > 0, true, n.text.vi);
  }
  // Provinces/leaves carry no own color; leaves have no en text (ADR 0103 §4).
  for (const name of ["Hà Nội", "Quảng Ninh", "Huế", "Đà Nẵng", "TP. Hồ Chí Minh", "Cần Thơ"]) {
    assert.equal(byVi(name).color ?? null, null);
    assert.equal(byVi(name).icon, "target");
  }
  assert.equal(byVi("Phở").icon, "heart");
  assert.equal(byVi("Vịnh Hạ Long").icon, "star");
  assert.equal(byVi("Tết Nguyên đán").icon, "people");
  assert.equal(byVi("Phở").text.en, undefined);
  // §5 showcase: done on two leaves, relative due on three (never hard-coded dates).
  assert.equal(byVi("Phở").done, true);
  assert.equal(byVi("Vịnh Hạ Long").done, true);
  // Relative Hạn only when a today is supplied at seed time (ADR 0103 §5);
  // exact offsets from a fixed seed date, never hard-coded in SAMPLE_FILE.
  const seeded = sampleState("2026-12-11");
  const dueOf = (name) => seeded.nodes.find((n) => n.text.vi === name).due;
  assert.equal(dueOf("Đường hoa Nguyễn Huệ"), "2026-12-18");
  assert.equal(dueOf("Lễ hội pháo hoa Đà Nẵng"), "2026-12-25");
  assert.equal(dueOf("Festival Huế"), "2027-01-01");
  assert.equal(byVi("Đường hoa Nguyễn Huệ").due ?? null, null); // no today -> no Hạn (SSR-safe)
  const walk = (n) => (n.c ?? []).forEach(walk);
  walk(SAMPLE_FILE.root);
  const raw = JSON.stringify(SAMPLE_FILE);
  assert.equal(/"due"/.test(raw), false);
});
