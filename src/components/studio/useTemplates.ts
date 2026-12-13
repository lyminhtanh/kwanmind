"use client";

import type { Dispatch, SetStateAction } from "react";
import type { MapState, Topic } from "@/lib/types";
import { addLibraryEntry, withActiveState } from "@/lib/mindmap";
import {type LibraryState} from "@/lib/library";
import type { WelcomeSeen } from "@/lib/welcome";
import {
  buildMapStateFromUserTemplate,
  checkUserTemplateSave,
  saveUserTemplatesToStorage,
  snapshotAsUserTemplate,
  type UserTemplate,
} from "@/lib/templates/user-templates";
import type { StudioStrings, UiLang } from "./strings";

export function useTemplates(args: {
  lib: LibraryState;
  map: MapState;
  activeName: string;
  ui: UiLang;
  t: StudioStrings;
  userTemplates: UserTemplate[];
  setUserTemplates: Dispatch<SetStateAction<UserTemplate[]>>;
  setLibEdited: Dispatch<SetStateAction<LibraryState | null>>;
  ioFeedback: (msg: string, err: boolean) => void;
  markWelcome: (kind: WelcomeSeen) => void;
  newMapId: () => string;
  textOf: (n: Topic | undefined) => string;
}) {
  const { lib, map, activeName, ui, t, userTemplates, setUserTemplates, setLibEdited, ioFeedback, markWelcome, newMapId, textOf } = args;
const createMapFromTemplate = async (templateId: string) => {
  try {
  const { loadTemplateBody, templateIndexEntry } = await import("@/lib/templates/templates");
  const entry_meta = templateIndexEntry(templateId);
  if (!entry_meta) return false;
  const body = await loadTemplateBody(templateId);
  const { buildMapStateFromTemplate } = await import("@/lib/templates/build");
  const flushed = withActiveState(lib, map, Date.now());
  const entry = {
    id: newMapId(),
    name: entry_meta.name[ui],
    updatedAt: Date.now(),
    state: buildMapStateFromTemplate(body, ui),
    folderId: null,
  };
  setLibEdited(addLibraryEntry(flushed, entry));
  markWelcome("acted");
  return true;
  } catch {
    ioFeedback(t.templateCreateError, true);
  }
  return false;
};

const saveCurrentAsUserTemplate = () => {
  const name = window.prompt(t.saveTemplateNamePrompt, textOf(map.nodes.find((n) => n.parent === 0) ?? map.nodes[0]) || activeName);
  if (name === null) return;
  if (!name.trim()) { ioFeedback(t.templateNameRequired, true); return; }
  const candidate = snapshotAsUserTemplate(map, name, `ut-${Date.now()}`, Date.now());
  const check = checkUserTemplateSave(userTemplates, candidate);
  if (!check.ok) {
    ioFeedback(check.reason === "topics" ? t.templateTooManyTopics : check.reason === "count" ? t.templateShelfFull : check.reason === "name" ? t.templateNameRequired : t.templateTooManyTopics, true);
    return;
  }
  const next = [...userTemplates, candidate];
  if (!saveUserTemplatesToStorage(window.localStorage, next)) { ioFeedback(t.templateNoSpace, true); return; }
  setUserTemplates(next);
  ioFeedback(t.templateSaved.replace("{name}", candidate.name), false);
};

const createMapFromUserTemplate = (templateId: string) => {
  const tpl = userTemplates.find((x) => x.id === templateId);
  if (!tpl) return false;
  try {
    const flushed = withActiveState(lib, map, Date.now());
    const entry = {
      id: newMapId(),
      name: tpl.name,
      updatedAt: Date.now(),
      state: buildMapStateFromUserTemplate(tpl, ui),
      folderId: null,
    };
    setLibEdited(addLibraryEntry(flushed, entry));
    markWelcome("acted");
    return true;
  } catch {
    ioFeedback(t.templateCreateError, true);
  }
  return false;
};
  return { createMapFromTemplate, saveCurrentAsUserTemplate, createMapFromUserTemplate };
}
