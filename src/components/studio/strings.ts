import { shellVi, shellEn } from "./strings-shell";
import { panelVi, panelEn } from "./strings-panel";
import { outlineVi, outlineEn } from "./strings-outline";
import { onboardingVi, onboardingEn } from "./strings-onboarding";
import { exportVi, exportEn } from "./strings-export";
import { historyVi, historyEn } from "./strings-history";
import { libraryVi, libraryEn } from "./strings-library";
import { studyVi, studyEn } from "./strings-study";
import { findVi, findEn } from "./strings-find";
import { guideVi, guideEn } from "./strings-guide";

export type UiLang = "vi" | "en";

export const STR = {
  vi: { ...shellVi, ...panelVi, ...outlineVi, ...onboardingVi, ...exportVi, ...historyVi, ...libraryVi, ...studyVi, ...findVi, ...guideVi },
  en: { ...shellEn, ...panelEn, ...outlineEn, ...onboardingEn, ...exportEn, ...historyEn, ...libraryEn, ...studyEn, ...findEn, ...guideEn },
} as const;

export type StudioStrings = { [K in keyof (typeof STR)["vi"]]: string };
