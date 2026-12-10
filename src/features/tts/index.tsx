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
      if (commandId === "tts.pause") controller?.pauseToggle();
      if (commandId === "tts.stop") controller?.stop();
      if (commandId.startsWith("tts.rate.")) controller?.setRate(Number(commandId.slice("tts.rate.".length)));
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
      <button type="button" className="km-railclose" aria-label={controller.paused ? t.ttsResume : controller.speaking ? t.ttsStop : t.ttsRead} aria-pressed={controller.speaking} onClick={() => controller?.toggle()}>
        {controller.paused ? t.ttsResume : controller.speaking ? t.ttsStop : t.ttsRead}
      </button>
      {controller.speaking && !controller.paused && controller.pauseSupported ? (
        <button type="button" className="km-railclose" data-testid="tts-pause" aria-label={t.ttsPause} onClick={() => controller?.pauseToggle()}>{t.ttsPause}</button>
      ) : null}
      <span role="group" aria-label={t.ttsSpeed} title={t.ttsSpeedNext}>
        {[0.75, 1, 1.25, 1.5].map((r) => (
          <button key={r} type="button" className="km-railclose" data-testid={`tts-rate-${r}`} aria-pressed={controller?.rate === r} aria-label={`${t.ttsSpeed} ${r}x`} onClick={() => controller?.setRate(r)}>{r}x</button>
        ))}
      </span>
      {onClose ? (
        <button type="button" className="km-railclose" aria-label={t.closeRail} onClick={onClose}>×</button>
      ) : null}
    </div>
  );
}

const module_: FeatureModule = { create: createTtsFeature, Panel: TtsFeaturePanel };
export default module_;
