"use client";

import type { DriveEvent, DriveState } from "@/lib/guide/flow/drive-flow";
import type { StudioStrings } from "./strings";

export function GuideDriveCard({
  t,
  state,
  busy,
  onEvent,
}: {
  t: StudioStrings;
  state: DriveState;
  busy: boolean;
  onEvent: (event: DriveEvent) => void;
}) {
  if (state.step === "idle") return null;
  return (
    <div className="km-stepcard" data-testid="drive-card" data-step={state.step}>
      <b>{t.driveCardTitle}</b>
      {state.step === "confirm" && state.linked ? (
        <>
          <p>{state.email ? t.driveCardBodyLinked.replace("{email}", state.email) : t.driveCardBodyLinkedNoEmail}</p>
          {state.error ? <p className="km-lb">{state.error}</p> : null}
          <div className="km-stepactions">
            <button type="button" disabled={busy} onClick={() => onEvent({ type: "CONNECT" })}>
              {t.driveSaveNow}
            </button>
            <button type="button" disabled={busy} onClick={() => onEvent({ type: "DISCONNECT" })}>
              {t.disconnectGoogle}
            </button>
            <button type="button" disabled={busy} onClick={() => onEvent({ type: "CLOSE" })}>
              {t.closePanel}
            </button>
          </div>
        </>
      ) : null}
      {state.step === "confirm" && !state.linked ? (
        <>
          <p>{t.driveCardBodyUnlinked}</p>
          {state.error ? <p className="km-lb">{state.error}</p> : null}
          <div className="km-stepactions">
            <button type="button" disabled={busy} onClick={() => onEvent({ type: "CONNECT" })}>
              {t.driveSignInAndSave}
            </button>
            <button type="button" disabled={busy} onClick={() => onEvent({ type: "CLOSE" })}>
              {t.closePanel}
            </button>
          </div>
        </>
      ) : null}
      {state.step === "working" ? <p className="km-lb">{t.driveWorking}</p> : null}
      {state.step === "done" ? (
        <>
          <p>{t.driveDoneLinked}</p>
          {state.email ? <p className="km-lb">{state.email}</p> : null}
          <div className="km-stepactions">
            <button type="button" disabled={busy} onClick={() => onEvent({ type: "DISCONNECT" })}>
              {t.disconnectGoogle}
            </button>
            <button type="button" onClick={() => onEvent({ type: "CLOSE" })}>
              {t.closePanel}
            </button>
          </div>
        </>
      ) : null}
      {state.step === "failed" ? (
        <>
          <p className="km-lb">{state.error}</p>
          <div className="km-stepactions">
            <button type="button" disabled={busy} onClick={() => onEvent({ type: "RETRY" })}>
              {t.retryBtn}
            </button>
            <button type="button" disabled={busy} onClick={() => onEvent({ type: "CLOSE" })}>
              {t.closePanel}
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
