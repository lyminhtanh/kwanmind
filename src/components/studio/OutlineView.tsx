import type { ReactNode } from "react";
import {
  childrenOf,
  flattenOutline,
  type MapState,
  type Topic,
} from "@/lib/mindmap";

interface Props {
  displayMap: MapState;
  root: Topic;
  maxLevel: number;
  onlyUnfinished: boolean;
  emptyText: string;
  textOf: (topic: Topic) => string;
  onToggleDone: (id: number, done: boolean) => void;
  onJump: (id: number) => void;
}

// Composite rendering: each topic row renders its children with the same
// component shape, recursively forming the nested list.
export function OutlineView({
  displayMap,
  root,
  maxLevel,
  onlyUnfinished,
  emptyText,
  textOf,
  onToggleDone,
  onJump,
}: Props) {
  const unfinishedIds = new Set(
    flattenOutline(displayMap, maxLevel, onlyUnfinished).map((n) => n.id),
  );

  const checkbox = (n: Topic) =>
    n.done !== null ? (
      <input
        type="checkbox"
        aria-label={textOf(n)}
        checked={n.done}
        onChange={(e) => onToggleDone(n.id, e.target.checked)}
      />
    ) : null;

  const renderNode = (n: Topic): ReactNode => {
    const kids = childrenOf(displayMap, n.id).filter((c) => c.level <= maxLevel);
    return (
      <li key={n.id}>
        {checkbox(n)}
        <span className="ot" onClick={() => onJump(n.id)}>
          {textOf(n)}
        </span>
        {kids.length ? <ul>{kids.map(renderNode)}</ul> : null}
      </li>
    );
  };

  const renderFiltered = (n: Topic): ReactNode => {
    const kids = childrenOf(displayMap, n.id).filter((c) => c.level <= maxLevel);
    const kidNodes = kids.map(renderFiltered).filter(Boolean);
    if (n.id !== 1 && !unfinishedIds.has(n.id)) return null;
    return (
      <li key={n.id}>
        {checkbox(n)}
        <span className="ot" onClick={() => onJump(n.id)}>
          {textOf(n)}
        </span>
        {kidNodes.length ? <ul>{kidNodes}</ul> : null}
      </li>
    );
  };

  return (
    <div className="km-ol">
      <ul>
        {onlyUnfinished ? renderFiltered(root) : (renderNode(root) ?? <li>{emptyText}</li>)}
      </ul>
    </div>
  );
}
