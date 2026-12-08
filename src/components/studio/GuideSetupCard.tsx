"use client";

import { useEffect, useRef, useState } from "react";
import checksums from "@/lib/cloud-guide-checksums.json";
import {
  loadSetup,
  saveSetupState,
  type SetupErrorCode,
  type SetupEvent,
  type SetupState,
} from "@/lib/guide/setup-machine";
import {
  browserSetupServices,
  readAssistantKey,
  removeGuideAiConfig,
} from "@/lib/guide/setup-services";
import type { StudioStrings } from "./strings";
import { basePathUrl } from "@/lib/base-path";

interface Props {
  t: StudioStrings;
  onCloseSetup: () => void;
  onConfiguredChange: () => void;
}

const STEP_TITLES = (t: StudioStrings) =>
  ({
    key: t.setupStepKey,
    cloudflare: t.setupStepWorker,
    secret: t.setupStepSecret,
    bindings: t.setupStepBindings,
    url: t.setupStepUrl,
  }) as const;

let machinePromise: Promise<typeof import("@/lib/guide/setup-machine")> | null = null;
const loadMachine = () =>
  (machinePromise ??= import("@/lib/guide/setup-machine"));

export function GuideSetupCard({ t, onCloseSetup, onConfiguredChange }: Props) {
  const [setup, setSetup] = useState<SetupState>(() => loadSetup().state);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const startedRef = useRef(false);
  const [keyValue, setKeyValue] = useState("");
  const [urlDraft, setUrlDraft] = useState(setup.url);
  const [copied, setCopied] = useState(false);
  const [workerState, setWorkerState] = useState<"idle" | "copied" | "mismatch">("idle");

  const run = async (ev: SetupEvent) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const { runSetup } = await loadMachine();
      const next = await runSetup(setup, ev, browserSetupServices);
      setSetup(next);
      saveSetupState(next);
      setKeyValue(readAssistantKey());
      if (next.step === "done") onConfiguredChange();
      if (ev.type === "SET_URL") setUrlDraft(next.url);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  useEffect(() => {
    if (setup.step === "idle" && !startedRef.current) {
      startedRef.current = true;
      void run({ type: "START" });
    }
    // Run once on mount / when reset to idle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setup.step]);

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const copyWorkerCode = async () => {
    try {
      const code = await (await fetch(basePathUrl("/setup/cloud-guide-worker.js"))).text();
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code));
      const hash = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
      if (hash !== checksums.worker) {
        setWorkerState("mismatch");
        return;
      }
      await navigator.clipboard.writeText(code);
      setWorkerState("copied");
    } catch {
      setWorkerState("mismatch");
    }
  };

  const titles = STEP_TITLES(t);
  const stepNumber =
    setup.step === "key"
      ? 1
      : setup.step === "cloudflare"
        ? 2
        : setup.step === "secret"
          ? 3
          : setup.step === "bindings"
            ? 4
            : setup.step === "url" || setup.step === "failed" || setup.step === "checking"
              ? 5
              : 0;
  const errorText = (code: SetupErrorCode | null) =>
    code === "key"
      ? t.checkFailKey
      : code === "origin"
        ? t.checkFailOrigin
        : code === "no-ai"
          ? t.checkFailNoAi
          : code === "bad-url"
            ? t.checkFailBadUrl
            : code === "save"
              ? t.checkFailSave
              : t.checkFailUnreachable;

  return (
    <div className="km-stepcard">
      {stepNumber > 0 ? (
        <div className="km-lb">{t.stepOf.replace("{n}", String(stepNumber)).replace("{total}", "5")}</div>
      ) : null}
      {setup.step === "key" ? (
        <>
          <b>{titles.key}</b>
          <p>{t.setupKeyBody}</p>
          <input type="text" readOnly value={keyValue} aria-label={t.setupStepKey} />
          <button type="button" disabled={busy || !keyValue} onClick={() => void copyText(keyValue)}>
            {t.copyKey}
          </button>
          {copied ? <p className="km-lb">{t.copied}</p> : null}
        </>
      ) : null}
      {setup.step === "cloudflare" ? (
        <>
          <b>{titles.cloudflare}</b>
          <p>{t.setupWorkerBody}</p>
          <button type="button" disabled={busy} onClick={() => void copyWorkerCode()}>
            {t.copyWorkerCode}
          </button>
          {workerState === "copied" ? <p className="km-lb">{t.copied}</p> : null}
          {workerState === "mismatch" ? <p className="km-hint err">{t.workerMismatch}</p> : null}
        </>
      ) : null}
      {setup.step === "secret" ? (
        <>
          <b>{titles.secret}</b>
          <p>{t.setupSecretBody}</p>
          <input type="text" readOnly value={keyValue} aria-label={t.setupStepKey} />
        </>
      ) : null}
      {setup.step === "bindings" ? (
        <>
          <b>{titles.bindings}</b>
          <p>{t.setupBindingsBody}</p>
        </>
      ) : null}
      {setup.step === "url" || setup.step === "failed" ? (
        <>
          <b>{titles.url}</b>
          <p>{t.setupUrlBody}</p>
          <input
            type="text"
            value={urlDraft}
            placeholder="https://…workers.dev"
            aria-label={t.workerUrlLabel}
            onChange={(e) => setUrlDraft(e.target.value)}
          />
          {setup.step === "failed" && setup.error ? <p className="km-hint err">{errorText(setup.error)}</p> : null}
        </>
      ) : null}
      {busy ? <p className="km-lb">{t.checking}</p> : null}
      {setup.step === "done" ? (
        <>
          <b>{t.setupDoneTitle}</b>
          <p>{t.setupDone}</p>
        </>
      ) : null}
      <div className="km-stepactions">
        {setup.step === "done" ? (
          <>
            <button
              type="button"
              onClick={() => {
                removeGuideAiConfig();
                onConfiguredChange();
                onCloseSetup();
              }}
            >
              {t.removeAiConfig}
            </button>
            <button type="button" onClick={onCloseSetup}>
              {t.closePanel}
            </button>
          </>
        ) : (
          <>
            {setup.step !== "key" ? (
              <button type="button" disabled={busy} onClick={() => void run({ type: "BACK" })}>
                {t.backBtn}
              </button>
            ) : null}
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                void run({ type: "CANCEL" });
                onCloseSetup();
              }}
            >
              {t.cancel}
            </button>
            {setup.step === "key" || setup.step === "cloudflare" || setup.step === "secret" || setup.step === "bindings" ? (
              <button type="button" disabled={busy} onClick={() => void run({ type: "NEXT" })}>
                {t.nextBtn}
              </button>
            ) : null}
            {setup.step === "url" || setup.step === "failed" ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void run({ type: "SET_URL", url: urlDraft })}
              >
                {t.checkBtn}
              </button>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

