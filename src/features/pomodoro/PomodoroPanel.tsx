"use client";

import { useState, useSyncExternalStore } from "react";
import type { StudioStrings } from "../../components/studio/strings";
import type { PomodoroController } from "./controller";
import { STEP_MIN, formatClock } from "./engine";

const WORK_PRESET_MINUTES = [10, 25, 50] as const;

export function PomodoroPanel({ t, controller, onClose }: { t: StudioStrings; controller: PomodoroController; onClose?: () => void }) {
  const snapshot = useSyncExternalStore(
    (onChange) => controller.subscribe(onChange),
    () => controller.getSnapshot(),
    () => controller.getSnapshot(),
  );
  const [clearArmed, setClearArmed] = useState(false);
  const { settings, timer } = snapshot;
  const idle = timer.phase === "idle";
  const clockText = idle ? formatClock(settings.workMin * 60_000) : formatClock(snapshot.remainingMs);
  const phaseText = timer.phase === "work" ? t.pomodoroPhaseWork : timer.phase === "break" ? t.pomodoroPhaseBreak : t.pomodoroPhaseIdle;

  return (
    <section className="km-pomodoro" role="dialog" aria-label={t.pomodoroTitle} data-testid="pomodoro-panel">
      <div className="km-pomodorohead">
        <b>{t.pomodoroTitle}</b>
        <span className="km-lb">{phaseText}</span>
        {onClose ? (
          <button type="button" aria-label={t.closePanel} onClick={onClose}>
            <span aria-hidden="true">{"×"}</span>
          </button>
        ) : null}
      </div>
      {timer.topicText ? <p className="km-pomodoro-topic">{timer.topicText}</p> : null}
      <div className="km-pomodoro-clock" aria-live="off">
        {clockText}
      </div>
      <div
        className="km-pomodoro-progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(snapshot.progress * 100)}
        aria-label={t.pomodoroTitle}
      >
        <span style={{ width: `${Math.round(snapshot.progress * 100)}%` }} />
      </div>

      {idle ? (
        <div className="km-pomodoro-steppers">
          <div className="km-pomodoro-stepper">
            <span>{t.pomodoroWorkMinutes}</span>
            <span className="km-pomodoro-stepbtns">
              <button type="button" aria-label={`${t.pomodoroWorkMinutes} -${STEP_MIN}`} onClick={() => controller.adjustWork(-STEP_MIN)}>
                {"−"}
              </button>
              <b>{settings.workMin}</b>
              <button type="button" aria-label={`${t.pomodoroWorkMinutes} +${STEP_MIN}`} onClick={() => controller.adjustWork(STEP_MIN)}>
                {"+"}
              </button>
            </span>
          </div>
          <div className="km-pomodoro-presets" role="group" aria-label={t.pomodoroWorkMinutes}>
            {WORK_PRESET_MINUTES.map((minutes) => (
              <button
                key={minutes}
                type="button"
                aria-pressed={settings.workMin === minutes}
                aria-label={t.pomodoroPresetWork.replace("{n}", String(minutes))}
                onClick={() => controller.adjustWork(minutes - settings.workMin)}
              >
                {minutes}
              </button>
            ))}
          </div>
          <div className="km-pomodoro-stepper">
            <span>{t.pomodoroBreakMinutes}</span>
            <span className="km-pomodoro-stepbtns">
              <button type="button" aria-label={`${t.pomodoroBreakMinutes} -${STEP_MIN}`} onClick={() => controller.adjustBreak(-STEP_MIN)}>
                {"−"}
              </button>
              <b>{settings.breakMin}</b>
              <button type="button" aria-label={`${t.pomodoroBreakMinutes} +${STEP_MIN}`} onClick={() => controller.adjustBreak(STEP_MIN)}>
                {"+"}
              </button>
            </span>
          </div>
        </div>
      ) : null}

      <div className="km-pomodoro-actions">
        {idle ? (
          <button type="button" className="km-pomodoro-main" aria-label={t.pomodoroStart} onClick={() => controller.start()}>
            <span aria-hidden="true">{"▶"}</span>
            <span className="km-easy-label">{t.pomodoroStart}</span>
          </button>
        ) : timer.paused ? (
          <button type="button" className="km-pomodoro-main" aria-label={t.pomodoroResume} onClick={() => controller.resume()}>
            <span aria-hidden="true">{"▶"}</span>
            <span className="km-easy-label">{t.pomodoroResume}</span>
          </button>
        ) : (
          <button type="button" className="km-pomodoro-main" aria-label={t.pomodoroPause} onClick={() => controller.pause()}>
            <span aria-hidden="true">{"❚❚"}</span>
            <span className="km-easy-label">{t.pomodoroPause}</span>
          </button>
        )}
        {!idle ? (
          <button type="button" aria-label={t.pomodoroReset} onClick={() => controller.reset()}>
            <span aria-hidden="true">{"↺"}</span>
            <span className="km-easy-label">{t.pomodoroReset}</span>
          </button>
        ) : null}
      </div>

      {timer.pendingDoneTopicId !== null ? (
        <button type="button" className="km-pomodoro-mark" onClick={() => controller.markDone()}>
          {t.pomodoroMarkDone}
        </button>
      ) : null}

      <p className="km-lb">{t.pomodoroSessionsDone.replace("{n}", String(snapshot.topicSessionCount))}</p>
      {snapshot.topicLastSession ? (
        <p className="km-lb">
          {t.pomodoroLastSession
            .replace("{date}", new Date(snapshot.topicLastSession.endedAt).toLocaleDateString())
            .replace("{minutes}", String(snapshot.topicTotalMinutes))}
        </p>
      ) : null}

      <div className="km-pomodoro-toggles">
        <label>
          <input type="checkbox" checked={settings.sound} onChange={(e) => controller.setSound(e.target.checked)} />
          <span>{t.pomodoroSound}</span>
        </label>
        <label>
          <input type="checkbox" checked={settings.vibrate} onChange={(e) => controller.setVibrate(e.target.checked)} />
          <span>{t.pomodoroVibrate}</span>
        </label>
      </div>

      <div className="km-pomodoro-clear">
        {clearArmed ? (
          <>
            <span>{t.pomodoroClearConfirm}</span>
            <button
              type="button"
              onClick={() => {
                controller.clearData();
                setClearArmed(false);
              }}
            >
              {t.pomodoroClearData}
            </button>
            <button type="button" onClick={() => setClearArmed(false)}>
              {t.cancel}
            </button>
          </>
        ) : (
          <button type="button" onClick={() => setClearArmed(true)}>
            {t.pomodoroClearData}
          </button>
        )}
      </div>
    </section>
  );
}
