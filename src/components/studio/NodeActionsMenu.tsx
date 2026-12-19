"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { COMMAND_SHORTCUTS } from "@/lib/command-shortcuts";
import { ShortcutKeys } from "./ShortcutKeys";

export interface NodeMenuLabels {
  child: string;
  sibling: string;
  checkbox: string;
  collapse: string;
  expandTopic: string;
  collapseTopic: string;
  featureOn: string;
  featureOff: string;
  multi: string;
  branchFocus: string;
  exitBranchFocus: string;
  mark: string;
  shape: string;
  crosslink: string;
  editTopic?: string;
  openRail: string;
  del: string;
  copyTopic?: string;
  pasteTopic?: string;
  pasteTopicSibling?: string;
  pasteChildTopic?: string;
  presentBranch?: string;
  presentFromTopic?: string;
  presentBranchUnavailable?: string;
  nodeGroupEdit: string;
  nodeGroupView: string;
  nodeGroupPresent: string;
  nodeGroupDanger: string;
}

export interface NodeMenuActions {
  addChild: () => void;
  addSibling: () => void;
  toggleDone: () => void;
  toggleCollapse: () => void;
  toggleMulti: () => void;
  toggleBranchFocus: () => void;
  openIcon: () => void;
  openShape: () => void;
  toggleCrosslink: () => void;
  openRail: () => void;
  delete: () => void;
  editTopic?: () => void;
  copyTopic?: () => void;
  pasteAsChild?: () => void;
  pasteAsSibling?: () => void;
  presentBranch?: () => void;
  presentFromTopic?: () => void;
}

interface Props {
  labels: NodeMenuLabels;
  actions: NodeMenuActions;
  onClose: () => void;
  locked: boolean;
  isRoot: boolean;
  full: boolean;
  done: boolean | null;
  collapsed: boolean;
  hasChildren: boolean;
  multiActive: boolean;
  branchFocused: boolean;
  crosslinkActive: boolean;
  autoFocus?: boolean;
  blockedReason?: (label: string) => string;
  lockedNote?: string;
  canPaste?: boolean;
}

function MenuGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="km-menu-group" role="group" aria-label={label}>
      <div className="km-menu-grouplabel" aria-hidden="true">{label}</div>
      <div className="km-menu-group-divider" aria-hidden="true" />
      {children}
    </div>
  );
}

function ItemContent({ label, shortcut, trailing }: { label: ReactNode; shortcut?: string; trailing?: ReactNode }) {
  return (
    <>
      <span className="km-menuitemlabel">{label}</span>
      {shortcut ? <ShortcutKeys shortcut={shortcut} className="km-menu-shortcut" /> : null}
      {trailing}
    </>
  );
}

export function NodeActionsMenu({
  labels: t,
  actions,
  onClose,
  locked,
  isRoot,
  full,
  done,
  collapsed,
  hasChildren,
  multiActive,
  branchFocused,
  crosslinkActive,
  autoFocus = false,
  blockedReason,
  lockedNote,
  canPaste = false,
}: Props) {
  const [note, setNote] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!autoFocus) return;
    rootRef.current?.querySelector<HTMLButtonElement>('button[role="menuitem"]:not(:disabled)')?.focus();
  }, [autoFocus]);

  const run = (fn: () => void) => () => {
    fn();
    onClose();
  };
  const lockedItem = (label: string, fn: () => void) => ({
    "aria-disabled": locked || undefined,
    title: locked ? (blockedReason?.(label) ?? label) : undefined,
    onClick: locked
      ? () => setNote(lockedNote ?? blockedReason?.(label) ?? label)
      : run(fn),
  });

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
    const items = [...rootRef.current!.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]:not(:disabled)')];
    if (!items.length) return;
    e.preventDefault();
    const idx = items.indexOf(document.activeElement as HTMLButtonElement);
    const next =
      e.key === "Home"
        ? items[0]
        : e.key === "End"
          ? items[items.length - 1]
          : items[(idx + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length];
    next?.focus();
  };

  return (
    <div ref={rootRef} className="km-menucol" role="menu" onKeyDown={onKeyDown}>
      <MenuGroup label={t.nodeGroupEdit}>
        {t.editTopic && actions.editTopic ? (
          <button type="button" role="menuitem" {...lockedItem(t.editTopic, actions.editTopic)}>
            <ItemContent label={t.editTopic} shortcut={COMMAND_SHORTCUTS.edit} />
          </button>
        ) : null}
        {full ? (
          <button type="button" role="menuitem" {...lockedItem(t.child, actions.addChild)}>
            <ItemContent label={t.child} shortcut={COMMAND_SHORTCUTS.child} />
          </button>
        ) : null}
        {full && !isRoot ? (
          <button type="button" role="menuitem" {...lockedItem(t.sibling, actions.addSibling)}>
            <ItemContent label={t.sibling} shortcut={COMMAND_SHORTCUTS.sibling} />
          </button>
        ) : null}
        {t.copyTopic && actions.copyTopic ? (
          <button type="button" role="menuitem" onClick={run(actions.copyTopic)}>
            <ItemContent label={t.copyTopic} shortcut={COMMAND_SHORTCUTS.copy} />
          </button>
        ) : null}
        {canPaste && !locked && t.pasteTopic && actions.pasteAsChild ? (
          <button type="button" role="menuitem" onClick={run(actions.pasteAsChild)}>
            <ItemContent label={t.pasteTopic} shortcut={COMMAND_SHORTCUTS.pasteChild} />
          </button>
        ) : null}
        {canPaste && !locked && !isRoot && t.pasteTopicSibling && actions.pasteAsSibling ? (
          <button type="button" role="menuitem" onClick={run(actions.pasteAsSibling)}>
            <ItemContent label={t.pasteTopicSibling} shortcut={COMMAND_SHORTCUTS.pasteSibling} />
          </button>
        ) : null}
        {full && !isRoot ? (
          <>
            <button
              type="button"
              role="menuitem"
              {...lockedItem(t.checkbox, actions.toggleDone)}
              aria-pressed={done !== null}
              className={done !== null ? "on" : ""}
            >
              <ItemContent
                label={t.checkbox}
                trailing={<span aria-hidden="true" className={`km-togglepill${done !== null ? " on" : ""}`}>{done !== null ? t.featureOn : t.featureOff}</span>}
              />
            </button>
            {hasChildren ? (
              <button type="button" role="menuitem" aria-expanded={!collapsed} onClick={run(actions.toggleCollapse)}>
                <ItemContent label={collapsed ? t.expandTopic : t.collapseTopic} />
              </button>
            ) : null}
          </>
        ) : null}
        {!isRoot ? (
          <>
            <button type="button" role="menuitem" {...lockedItem(t.mark, actions.openIcon)}>
              <ItemContent label={t.mark} />
            </button>
            <button type="button" role="menuitem" {...lockedItem(t.shape, actions.openShape)}>
              <ItemContent label={`${t.shape}…`} />
            </button>
            <button
              type="button"
              role="menuitem"
              {...lockedItem(t.crosslink, actions.toggleCrosslink)}
              aria-pressed={crosslinkActive}
              className={crosslinkActive ? "on" : ""}
            >
              <ItemContent label={t.crosslink} shortcut={COMMAND_SHORTCUTS.crosslink} />
            </button>
          </>
        ) : null}
      </MenuGroup>
      <MenuGroup label={t.nodeGroupView}>
        {!isRoot ? (
          <>
            <button
              type="button"
              role="menuitem"
              aria-pressed={multiActive}
              className={multiActive ? "on" : ""}
              onClick={run(actions.toggleMulti)}
            >
              <ItemContent label={t.multi} />
            </button>
            <button
              type="button"
              role="menuitem"
              aria-pressed={branchFocused}
              className={branchFocused ? "on" : ""}
              onClick={run(actions.toggleBranchFocus)}
            >
              <ItemContent label={branchFocused ? t.exitBranchFocus : t.branchFocus} shortcut={COMMAND_SHORTCUTS.branchFocus} />
            </button>
          </>
        ) : null}
        <button type="button" role="menuitem" onClick={run(actions.openRail)}>
          <ItemContent label={t.openRail} />
        </button>
      </MenuGroup>
      {!isRoot && t.presentBranch ? (
        <MenuGroup label={t.nodeGroupPresent}>
          {actions.presentBranch ? (
            <button type="button" role="menuitem" onClick={run(actions.presentBranch)}>
              <ItemContent label={t.presentBranch} />
            </button>
          ) : t.presentBranchUnavailable ? (
            <button type="button" role="menuitem" aria-disabled="true" title={t.presentBranchUnavailable}>
              <ItemContent label={t.presentBranch} />
            </button>
          ) : null}
          {t.presentFromTopic && actions.presentFromTopic ? (
            <button type="button" role="menuitem" onClick={run(actions.presentFromTopic)}>
              <ItemContent label={t.presentFromTopic} />
            </button>
          ) : null}
        </MenuGroup>
      ) : null}
      {!isRoot ? (
        <MenuGroup label={t.nodeGroupDanger}>
          <button type="button" role="menuitem" {...lockedItem(t.del, actions.delete)} className="km-danger">
            <ItemContent label={t.del} shortcut={COMMAND_SHORTCUTS.delete} />
          </button>
        </MenuGroup>
      ) : null}
      {note ? <p className="km-menu-blockednote" role="status">{note}</p> : null}
    </div>
  );
}
