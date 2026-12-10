// Controller port-level test (EU v4 luồng 19): Start with no selected topic
// must notify "Chọn một Chủ đề trước" instead of silently doing nothing.

import test from "node:test";
import assert from "node:assert/strict";
import { createPomodoroController } from "./controller.ts";

function fakePorts(selection) {
  const calls = { notify: [], chip: [] };
  const ports = {
    storage: { get: () => null, set: () => undefined, clear: () => undefined },
    clock: { now: () => 1_000_000, every: () => () => undefined },
    map: {
      selection: () => selection,
      topicText: () => "",
      writeDone: () => ({ ok: true }),
      tasks: () => [],
    },
    ui: {
      chip: { set: (chip) => calls.chip.push(chip) },
      palette: { register: () => undefined },
      openPanel: () => undefined,
    },
    notify: (message) => calls.notify.push(message),
  };
  return { ports, calls };
}

test("start with no selected topic notifies and stays idle", () => {
  const { ports, calls } = fakePorts(null);
  const controller = createPomodoroController(ports);
  controller.start();
  assert.equal(calls.notify.length, 1);
  assert.equal(calls.notify[0].vi, "Chọn một Chủ đề trước");
  assert.equal(calls.notify[0].en, "Choose a topic first");
  assert.equal(controller.getSnapshot().timer.phase, "idle");
  controller.dispose();
});

test("start with a selected topic runs without the pick-topic notice", () => {
  const { ports, calls } = fakePorts({ id: 1, text: "Gốc" });
  const controller = createPomodoroController(ports);
  controller.start();
  assert.equal(controller.getSnapshot().timer.phase, "work");
  assert.equal(calls.notify.length, 0);
  controller.dispose();
});
