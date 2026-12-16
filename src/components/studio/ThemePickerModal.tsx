"use client";
// Theme picker modal (grill2-chrome, clean mode): the More-menu "Chủ đề"
// entry opens this dialog instead of the Easy-Read Hiển thị page. It reuses
// the onboarding wizard's theme step (light/dark/system seg, ADR 0111) and
// stylesheet step list (BUILTIN_STYLESHEETS over STYLE_GALLERY, the same
// source OnboardingCard and the Hiển thị page render) — no forked list.
// Choosing a preset applies immediately via the same handler the Hiển thị
// page uses; the choice persists per-device under the existing keys.
import { useEffect, useRef } from "react";
import { BUILTIN_STYLESHEETS } from "@/lib/builtin-stylesheets";
import type { ThemeMode } from "@/lib/theme";
import type { StudioStrings } from "./strings";

export function ThemePickerModal({
  t,
  ui,
  theme,
  themeAutoLabel,
  presetId,
  onSetTheme,
  onChoosePreset,
  onClose,
}: {
  t: StudioStrings;
  ui: "vi" | "en";
  theme: ThemeMode;
  themeAutoLabel: string;
  presetId: string;
  onSetTheme: (v: ThemeMode) => void;
  onChoosePreset: (id: string) => void;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    // Focusing the close button scrolls the sheet; reopen at the top.
    if (dialogRef.current) dialogRef.current.scrollTop = 0;
    // Escape closes the picker even when focus sits outside the dialog
    // (reaudit2 C-detail #2: Escape must not leave the popover up).
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  return (
    <div className="km-helpwrap">
      <button type="button" className="km-helpscrim" aria-label={t.obClose} onClick={onClose} />
      <div
        ref={dialogRef}
        className="km-help km-thememodal"
        role="dialog"
        aria-modal="true"
        aria-label={t.cleanThemeMenu}
        data-testid="theme-picker-modal"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            onClose();
          }
        }}
      >
        <h2 className="km-rc-title">{t.cleanThemeMenu}</h2>
        <p className="km-ob-title">{t.obThemeTitle}</p>
        <div className="km-seg km-popseg" role="group" aria-label={t.obThemeTitle}>
          {([
            ["auto", themeAutoLabel],
            ["light", t.themeLight],
            ["dark", t.themeDark],
          ] as [ThemeMode, string][]).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={theme === value ? "on" : ""}
              role="menuitemradio"
              aria-checked={theme === value}
              data-testid={`theme-modal-pick-${value}`}
              title={label}
              aria-label={label}
              onClick={() => onSetTheme(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="km-ob-title">{t.obStylesheetTitle}</p>
        <div className="km-ob-row km-ob-presets" role="group" aria-label={t.obStylesheetTitle}>
          {BUILTIN_STYLESHEETS.map((sh) => (
            <button
              key={sh.id}
              type="button"
              className={presetId === sh.id ? "km-ob-btn km-ob-btn-selected" : "km-ob-btn"}
              data-testid={`theme-modal-preset-${sh.id}`}
              aria-pressed={presetId === sh.id}
              onClick={() => onChoosePreset(sh.id)}
              style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
            >
              <span
                aria-hidden="true"
                data-testid={`theme-modal-preset-swatch-${sh.id}`}
                className="km-ob-swatch"
                style={{ background: `linear-gradient(90deg, ${sh.colors.bg} 50%, ${sh.branchColors[0]?.bg ?? sh.colors.bg} 50%)` }}
              />
              {presetId === sh.id ? <span aria-hidden="true">✓</span> : null}
              {ui === "vi" ? sh.nameVi : sh.nameEn}
            </button>
          ))}
        </div>
        <div className="km-ob-row">
          <button type="button" ref={closeRef} className="km-ob-btn" data-testid="theme-modal-close" onClick={onClose}>
            {t.obClose}
          </button>
        </div>
      </div>
    </div>
  );
}
