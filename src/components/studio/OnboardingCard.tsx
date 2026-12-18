"use client";
// Onboarding card (PO-O5, ADR 0111): thin bottom sheet on mobile, anchored
// bottom-left on desktop. Always-visible worded "Đóng" button >=48px, text
// >=17px, collapses to a slim bar on canvas touch without disappearing.

import { BUILTIN_STYLESHEETS } from "@/lib/builtin-stylesheets";
import { ONBOARDING_ORDER, type OnboardingEvent, type OnboardingState } from "@/lib/guide/onboarding";
import type { StudioStrings } from "./strings";

interface Props {
  state: OnboardingState;
  t: StudioStrings;
  lang: "vi" | "en";
  mismatch: boolean;
  onEvent: (ev: OnboardingEvent) => void;
  collapsed: boolean;
  onCollapsedChange: (v: boolean) => void;
  onPickEasy?: () => void;
}

export function OnboardingCard({ state, t, lang, mismatch, onEvent, collapsed, onCollapsedChange, onPickEasy }: Props) {
  const setCollapsed = onCollapsedChange;
  const effCollapsed = collapsed;
  if (state.step === "idle" || state.step === "done") return null;

  if (effCollapsed) {
    return (
      <button
        type="button"
        className="km-ob-bar"
        data-testid="onboarding-bar"
        onClick={() => setCollapsed(false)}
      >
        {t.obCollapsed}
      </button>
    );
  }

  const closeBtn = (
    <button
      type="button"
      className="km-ob-close"
      data-testid="onboarding-close"
      onClick={() => setCollapsed(true)}
      aria-label={t.obCloseLabel}
      style={{ minWidth: 48, minHeight: 48 }}
    >
      {t.obClose}
    </button>
  );
  const skipAll = (
    <button type="button" className="km-ob-btn km-ob-btn-skipall" data-testid="onboarding-skip-all" onClick={() => onEvent({ type: "CANCEL" })}>
      {t.obSkipAll}
    </button>
  );
  const skip = (
    <button type="button" className="km-ob-btn" data-testid="onboarding-skip" onClick={() => onEvent({ type: "SKIP" })}>
      {t.obSkip}
    </button>
  );
  const back = state.step !== "theme" ? (
    <button type="button" className="km-ob-btn" data-testid="onboarding-back" onClick={() => onEvent({ type: "BACK" })}>
      {t.obBack}
    </button>
  ) : null;
  // First step offers a plain "Tiếp" (keep the current/default Gam màu) so
  // the forward path does not require committing to a theme choice first.
  const next = state.step === "theme" || state.step === "stylesheet" ? (
    <button type="button" className="km-ob-btn" data-testid="onboarding-next" onClick={() => onEvent({ type: "NEXT" })}>
      {t.obNext}
    </button>
  ) : null;

  let body: React.ReactNode = null;
  if (state.step === "theme") {
    body = (
      <>
        <p className="km-ob-title">{t.obThemeTitle}</p>
        <div className="km-ob-row" role="group" aria-label={t.obThemeTitle}>
          {([["light", t.obThemeLight, "onboarding-theme-light"], ["dark", t.obThemeDark, "onboarding-theme-dark"], ["system", t.obThemeSystem, "onboarding-theme-system"]] as const).map(([choice, label, tid]) => (
            <button key={choice} type="button" className={state.themeChoice === choice ? "km-ob-btn km-ob-btn-selected" : "km-ob-btn"} data-testid={tid} aria-pressed={state.themeChoice === choice} onClick={() => onEvent({ type: "PICK_THEME", choice })}>
              {state.themeChoice === choice ? <span aria-hidden="true" data-testid={`${tid}-check`}>✓ </span> : null}{label}
            </button>
          ))}
        </div>
        {onPickEasy ? <div className="km-ob-row"><button type="button" className="km-ob-btn" data-testid="onboarding-easy-large" onClick={onPickEasy}>{t.obEasyLarge}</button></div> : null}
        <p className="km-ob-text" data-testid="onboarding-theme-system-hint">{t.obThemeSystemHint}</p>
      </>
    );
  } else if (state.step === "stylesheet") {
    body = (
      <>
        <p className="km-ob-title">{t.obStylesheetTitle}</p>
        <div className="km-ob-row km-ob-presets" role="group" aria-label={t.obStylesheetTitle}>
          {BUILTIN_STYLESHEETS.map((sh) => (
            <button
              key={sh.id}
              type="button"
              className={state.stylesheetChoice === sh.id ? "km-ob-btn km-ob-btn-selected" : "km-ob-btn"}
              data-testid={`onboarding-preset-${sh.id}`}
              aria-pressed={state.stylesheetChoice === sh.id}
              onClick={() => onEvent({ type: "PICK_STYLESHEET", id: sh.id })}
              style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
            >
              <span
                aria-hidden="true"
                data-testid={`onboarding-preset-swatch-${sh.id}`}
                className="km-ob-swatch"
                style={{ background: `linear-gradient(90deg, ${sh.colors.bg} 50%, ${sh.branchColors[0]?.bg ?? sh.colors.bg} 50%)` }}
              />
              {state.stylesheetChoice === sh.id ? <span aria-hidden="true" data-testid={`onboarding-preset-check-${sh.id}`}>✓</span> : null}
              {lang === "vi" ? sh.nameVi : sh.nameEn}
            </button>
          ))}
        </div>
        <p className="km-ob-text km-ob-scrollhint" data-testid="onboarding-presets-scroll-hint">{t.obScrollHint}</p>
        {mismatch ? <p className="km-ob-text" data-testid="onboarding-mismatch">{t.obMismatchHint}</p> : null}
      </>
    );
  } else if (state.step === "sample") {
    body = (
      <>
        <p className="km-ob-title">{t.obSampleTitle}</p>
        <div className="km-ob-row">
          <button type="button" className="km-ob-btn" data-testid="onboarding-open-sample" onClick={() => onEvent({ type: "OPEN_SAMPLE" })}>{t.obSampleOpen}</button>
          <button type="button" className="km-ob-btn" data-testid="onboarding-dismiss-sample" onClick={() => onEvent({ type: "DISMISS_SAMPLE" })}>{t.obSampleClose}</button>
        </div>
      </>
    );
  } else if (state.step === "firstMap") {
    body = (
      <>
        <p className="km-ob-title">{t.obFirstMapTitle}</p>
        <div className="km-ob-row">
          <button type="button" className="km-ob-btn" data-testid="onboarding-first-map-guide" onClick={() => onEvent({ type: "START_FIRST_MAP" })}>{t.obFirstMapGuide}</button>
          <button type="button" className="km-ob-btn" data-testid="onboarding-first-map-template" onClick={() => onEvent({ type: "START_FROM_TEMPLATE" })}>{t.obFirstMapTemplate}</button>
        </div>
      </>
    );
  } else if (state.step === "failed") {
    body = (
      <>
        <p className="km-ob-text">{t.obFailed}</p>
        <div className="km-ob-row">
          <button type="button" className="km-ob-btn" data-testid="onboarding-retry" onClick={() => onEvent({ type: "RETRY" })}>{t.obRetry}</button>
        </div>
      </>
    );
  }

  const stepIdx = ONBOARDING_ORDER.indexOf(state.step as (typeof ONBOARDING_ORDER)[number]);
  const stepLabel = stepIdx >= 0 ? t.obStep.replace("{n}", String(stepIdx + 1)).replace("{total}", String(ONBOARDING_ORDER.length)) : null;
  const cardLabel = state.step === "theme" ? t.obThemeTitle
    : state.step === "stylesheet" ? t.obStylesheetTitle
    : state.step === "sample" ? t.obSampleTitle
    : state.step === "firstMap" ? t.obFirstMapTitle
    : t.obFailed;
  return (
    <section className="km-ob-card" data-testid="onboarding-card" data-step={state.step} aria-label={cardLabel}>
      {closeBtn}
      {stepLabel ? <p className="km-ob-step" data-testid="onboarding-step">{stepLabel}</p> : null}
      {body}
      <div className="km-ob-row km-ob-foot">{back}{next}{skip}{skipAll}</div>
    </section>
  );
}
