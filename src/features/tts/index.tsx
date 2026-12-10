"use client";

import type { FeatureHandle, FeatureModule, FeaturePorts } from "../../lib/features/ports";
import type { StudioStrings } from "../../components/studio/strings";
import { createTtsController, type TtsController } from "./controller";

let controller: TtsController | null = null;

export function createTtsFeature(ports: FeaturePorts): FeatureHandle {
  controller?.dispose();
  controller = createTtsController(ports);
  return {
    runCommand(commandId: string) {
      if (commandId === "tts.read" || commandId === "tts.toggle") controller?.toggle();
      if (commandId === "tts.stop") controller?.stop();
    },
    dispose() {
      controller?.dispose();
      controller = null;
    },
  };
}

export function TtsFeaturePanel({ t, onClose }: { t: StudioStrings; onClose?: () => void }) {
  if (!controller) return null;
  const vi = t === undefined;
  void vi;
  return (
    <div className="km-note">
      <button type="button" className="km-railclose" aria-label={t.ttsRead} aria-pressed={controller.speaking} onClick={() => controller?.toggle()}>
        {(t as StudioStrings).ttsRead}
      </button>
      {onClose ? (
        <button type="button" className="km-railclose" aria-label={t.closeRail} onClick={onClose}>×</button>
      ) : null}
    </div>
  );
}

const module_: FeatureModule = { create: createTtsFeature, Panel: TtsFeaturePanel };
export default module_;
