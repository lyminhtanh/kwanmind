"use client";

import { useEffect, useRef, useState } from "react";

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
  /** Always list child/sibling/checkbox/collapse (context menu); the floatbar ⋯ only folds them in on narrow screens. */
  full: boolean;
  done: boolean | null;
  collapsed: boolean;
  hasChildren: boolean;
  multiActive: boolean;
  branchFocused: boolean;
  crosslinkActive: boolean;
  autoFocus?: boolean;
  /** ADR 0053: reason template with {label} for locked (blocked) items. */
  blockedReason?: (label: string) => string;
  lockedNote?: string;
  canPaste?: boolean;
}

/** The one per-node command list (ADR 0049): floatbar ⋯ and the canvas context menu render the same items. */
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
      {full ? (
        <button role="menuitem" {...lockedItem(t.child, actions.addChild)}>
          {t.child}
        </button>
      ) : null}
      {t.copyTopic && actions.copyTopic ? (
        <button role="menuitem" onClick={run(actions.copyTopic)}>
          {t.copyTopic}
        </button>
      ) : null}
      {canPaste && !locked && t.pasteTopic && actions.pasteAsChild ? (
        <button role="menuitem" onClick={run(actions.pasteAsChild)}>
          {t.pasteTopic}
        </button>
      ) : null}
      {canPaste && !locked && !isRoot && t.pasteTopicSibling && actions.pasteAsSibling ? (
        <button role="menuitem" onClick={run(actions.pasteAsSibling)}>
          {t.pasteTopicSibling}
        </button>
      ) : null}
      {!isRoot ? (
        <>
          {full ? (
            <>
              <span className="km-sep km-seph" aria-hidden="true" />
              <button role="menuitem" {...lockedItem(t.sibling, actions.addSibling)}>
                {t.sibling}
              </button>
              {/* eslint-disable-next-line jsx-a11y/role-supports-aria-props -- PO-M6 toggle state */}
              <button
                role="menuitem"
                {...lockedItem(t.checkbox, actions.toggleDone)}
                aria-pressed={done !== null}
                className={done !== null ? "on" : ""}
              >
                <span>{t.checkbox}</span>
                <span aria-hidden="true" className={`km-togglepill${done !== null ? " on" : ""}`}>{done !== null ? t.featureOn : t.featureOff}</span>
              </button>
              {hasChildren ? (
                <button role="menuitem" aria-expanded={!collapsed} onClick={run(actions.toggleCollapse)}>
                  {collapsed ? t.expandTopic : t.collapseTopic}
                </button>
              ) : null}
            </>
          ) : null}
          {/* eslint-disable-next-line jsx-a11y/role-supports-aria-props -- PO-M6 toggle state */}
          <button
            role="menuitem"
            aria-pressed={multiActive}
            className={multiActive ? "on" : ""}
            onClick={run(actions.toggleMulti)}
          >
            {t.multi}
          </button>
          {/* eslint-disable-next-line jsx-a11y/role-supports-aria-props -- PO-BF toggle state */}
          <button
            role="menuitem"
            aria-pressed={branchFocused}
            className={branchFocused ? "on" : ""}
            onClick={run(actions.toggleBranchFocus)}
          >
            {branchFocused ? t.exitBranchFocus : t.branchFocus}
          </button>
          <span className="km-sep km-seph" aria-hidden="true" />
          <button role="menuitem" {...lockedItem(t.mark, actions.openIcon)}>
            {t.mark}
          </button>
          <button role="menuitem" {...lockedItem(t.shape, actions.openShape)}>
            {t.shape}…
          </button>
          {/* eslint-disable-next-line jsx-a11y/role-supports-aria-props -- PO-M6 toggle state */}
          <button
            role="menuitem"
            {...lockedItem(t.crosslink, actions.toggleCrosslink)}
            aria-pressed={crosslinkActive}
            className={crosslinkActive ? "on" : ""}
          >
            {t.crosslink}
          </button>
          <button role="menuitem" onClick={run(actions.openRail)}>
            {t.openRail}
          </button>
          {t.editTopic && actions.editTopic ? (
            <button role="menuitem" {...lockedItem(t.editTopic, actions.editTopic)}>
              {t.editTopic}
            </button>
          ) : null}
          {t.presentBranch && actions.presentBranch ? (
            <button role="menuitem" onClick={run(actions.presentBranch)}>
              {t.presentBranch}
            </button>
          ) : t.presentBranch && t.presentBranchUnavailable ? (
            <button role="menuitem" aria-disabled="true" title={t.presentBranchUnavailable}>
              {t.presentBranch}
            </button>
          ) : null}
          {t.presentFromTopic && actions.presentFromTopic ? (
            <button role="menuitem" onClick={run(actions.presentFromTopic)}>
              {t.presentFromTopic}
            </button>
          ) : null}
          <span className="km-sep km-seph" aria-hidden="true" />
          <button role="menuitem" {...lockedItem(t.del, actions.delete)} className="km-danger">
            {t.del}
          </button>
          {note ? <p className="km-menu-blockednote" role="status">{note}</p> : null}
        </>
      ) : (
        <>
          {/* Audit C #5: the root Chủ đề keeps the same discoverable exits as
              the floatbar — edit its text and open Ngăn chi tiết (no delete:
              the root cannot be deleted). */}
          <span className="km-sep km-seph" aria-hidden="true" />
          {t.editTopic && actions.editTopic ? (
            <button role="menuitem" {...lockedItem(t.editTopic, actions.editTopic)}>
              {t.editTopic}
            </button>
          ) : null}
          <button role="menuitem" onClick={run(actions.openRail)}>
            {t.openRail}
          </button>
          {note ? <p className="km-menu-blockednote" role="status">{note}</p> : null}
        </>
      )}
    </div>
  );
}
