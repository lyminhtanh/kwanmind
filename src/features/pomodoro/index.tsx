"use client";

import type { FeatureHandle, FeatureModule, FeaturePorts } from "../../lib/features/ports";
import type { StudioStrings } from "../../components/studio/strings";
import { createPomodoroController, type PomodoroController } from "./controller";
import { PomodoroPanel } from "./PomodoroPanel";

let controller: PomodoroController | null = null;

export function createPomodoroFeature(ports: FeaturePorts): FeatureHandle {
  controller?.dispose();
  controller = createPomodoroController(ports);
  return {
    runCommand(commandId: string) {
      if (commandId === "pomodoro.open") ports.ui.openPanel();
    },
    dispose() {
      controller?.dispose();
      controller = null;
    },
  };
}

export function PomodoroFeaturePanel({ t, onClose }: { t: StudioStrings; onClose?: () => void }) {
  if (!controller) return null;
  return <PomodoroPanel t={t} controller={controller} onClose={onClose} />;
}

const module_: FeatureModule = {
  create: createPomodoroFeature,
  Panel: PomodoroFeaturePanel,
};

export default module_;
