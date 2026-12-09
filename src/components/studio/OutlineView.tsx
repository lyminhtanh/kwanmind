import type { ReactNode } from "react";
import { LinkIcon, TopicIcon } from "./TopicIcon";
import type { TopicIconId } from "@/lib/topic-icon-paths";
import {
  childrenOf,
  flattenOutline,
  foldForSearch,
  getTopic,
  highlightIntervals,
  searchOutline,
  type MapState,
  topicColorDimmedIds,
  topicColorsInState,
  normalizeTopicColor,
  localTodayISO,
  dueStatus,
  dueDayDiff,
  compareDue,
  type TopicColor,
  type Topic,
} from "@/lib/mindmap";

interface Props {
  displayMap: MapState;
  root: Topic;
  maxLevel: number;
  onlyUnfinished: boolean;
  emptyText: string;
  query: string;
  noResultsText: string;
  textOf: (topic: Topic) => string;
  onToggleDone: (id: number, done: boolean) => void;
  onJump: (id: number) => void;
  onResultJump: (id: number) => void;
  iconLabels?: Record<TopicIconId, string>;
  externalLinkLabel?: string;
  colorFilter?: TopicColor | null;
  onColorFilter?: (c: TopicColor | null) => void;
  colorLabels?: Record<TopicColor, string>;
  allColorLabel?: string;
  dueLabels?: { today: string; overdue1: string; overdue: string; in1: string; inDays: string; done: string };
}

// Composite rendering: each topic row renders its children with the same
// component shape, recursively forming the nested list. With a non-empty
// search query the outline switches to a flat preorder result list instead.
export function OutlineView({
  displayMap,
  root,
  maxLevel,
  onlyUnfinished,
  emptyText,
  query,
  noResultsText,
  textOf,
  onToggleDone,
  onJump,
  onResultJump,
  iconLabels,
  externalLinkLabel,
  colorFilter = null,
  onColorFilter,
  colorLabels,
  allColorLabel,
  dueLabels,
}: Props) {
  const dimmed = topicColorDimmedIds(displayMap, colorFilter);
  const present = topicColorsInState(displayMap).colors.filter((c) => c !== "neutral");
  const colorChip = (n: Topic) => { const c = normalizeTopicColor(n.color); return c !== "neutral" && colorLabels ? (<span><span aria-hidden="true" className="km-topiccolor-dot" data-topic-color={c} /> {colorLabels[c]}</span>) : null; };
  const filterBar = onColorFilter && present.length ? (<div role="group" aria-label={allColorLabel}><button type="button" aria-pressed={colorFilter === null} onClick={() => onColorFilter(null)}>{allColorLabel}</button>{present.map((c) => (<button key={c} type="button" aria-pressed={colorFilter === c} onClick={() => onColorFilter(colorFilter === c ? null : c)}><span aria-hidden="true" className="km-topiccolor-dot" data-topic-color={c} /> {colorLabels?.[c] ?? c}</button>))}</div>) : null;
  const icon = (n: Topic) =>
    n.icon ? (
      <span className="km-nodeicon" title={iconLabels?.[n.icon]}>
        <TopicIcon id={n.icon} size={14} />
      </span>
    ) : null;
  const linkIcon = (n: Topic) =>
    n.url ? (
      <a
        className="km-nodeicon"
        href={n.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={externalLinkLabel}
        title={externalLinkLabel}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <LinkIcon size={14} />
      </a>
    ) : null;
  const unfinishedIds = new Set(
    flattenOutline(displayMap, maxLevel, onlyUnfinished).map((n) => n.id),
  );

  const today = localTodayISO();
  const dueBadge = (n: Topic) => {
    if (!dueLabels || n.done === null || !n.due) return null;
    const st = dueStatus(n, today); const diff = dueDayDiff(n.due, today);
    const text = st === "overdue" ? (diff === -1 ? dueLabels.overdue1 : dueLabels.overdue.replace("{n}", String(-diff)))
      : st === "today" ? dueLabels.today
      : st === "upcoming" ? (diff === 1 ? dueLabels.in1 : dueLabels.inDays.replace("{n}", String(diff)))
      : st === "done" ? dueLabels.done : null;
    if (!text) return null;
    return (<span className="km-duebadge" data-due-status={st} aria-label={`${n.due}: ${text}`}>{st === "overdue" ? "⚠ " : ""}{n.due} · {text}</span>);
  };
  const checkbox = (n: Topic) =>
    n.done !== null ? (
      <input
        type="checkbox"
        aria-label={textOf(n)}
        checked={n.done}
        onChange={(e) => onToggleDone(n.id, e.target.checked)}
      />
    ) : null;

  const foldedQuery = foldForSearch(query.trim());
  if (foldedQuery) {
    const results = searchOutline(displayMap, maxLevel, foldedQuery, onlyUnfinished, textOf);
    const pathOf = (n: Topic): string[] => {
      const parts: string[] = [];
      for (let cur = getTopic(displayMap, n.parent); cur; cur = getTopic(displayMap, cur.parent)) {
        parts.unshift(textOf(cur));
      }
      return parts;
    };
    const highlighted = (n: Topic): ReactNode => {
      const text = textOf(n);
      const intervals = highlightIntervals(text, foldedQuery);
      if (!intervals.length) return text;
      const out: ReactNode[] = [];
      let pos = 0;
      intervals.forEach(([a, b], i) => {
        if (a > pos) out.push(text.slice(pos, a));
        out.push(<mark key={i}>{text.slice(a, b)}</mark>);
        pos = b;
      });
      if (pos < text.length) out.push(text.slice(pos));
      return out;
    };
    return (
      <div className="km-ol">{filterBar}
        {results.length ? (
          <ul className="km-search">
            {results.map((n) => {
              const path = pathOf(n);
              return (
                <li key={n.id} className={dimmed.has(n.id) ? "color-dim" : undefined}>
                  {checkbox(n)}
                  {colorChip(n)}
                  {icon(n)}
                  {linkIcon(n)}
                  <span className="ot" onClick={() => onResultJump(n.id)}>{highlighted(n)}</span>
                  {dueBadge(n)}
                  {path.length ? (
                    <div className="km-path" onClick={() => onResultJump(n.id)}>
                      {path.join(" › ")}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="km-lb">{noResultsText}</p>
        )}
      </div>
    );
  }

  const renderNode = (n: Topic): ReactNode => {
    const kids = childrenOf(displayMap, n.id).filter((c) => c.level <= maxLevel);
    return (
      <li key={n.id} className={dimmed.has(n.id) ? "color-dim" : undefined}>
        {checkbox(n)}
        {colorChip(n)}
        {icon(n)}
        {linkIcon(n)}
        <span className="ot" onClick={() => onJump(n.id)}>{textOf(n)}</span>
        {dueBadge(n)}
        {kids.length ? <ul>{kids.map(renderNode)}</ul> : null}
      </li>
    );
  };

  const renderFiltered = (n: Topic): ReactNode => {
    const kids = childrenOf(displayMap, n.id).filter((c) => c.level <= maxLevel).sort((a,b)=>compareDue(a,b,today));
    const kidNodes = kids.map(renderFiltered).filter(Boolean);
    if (n.id !== 1 && !unfinishedIds.has(n.id)) return null;
    return (
      <li key={n.id} className={dimmed.has(n.id) ? "color-dim" : undefined}>
        {checkbox(n)}
        {colorChip(n)}
        {icon(n)}
        {linkIcon(n)}
        <span className="ot" onClick={() => onJump(n.id)}>{textOf(n)}</span>
        {dueBadge(n)}
        {kidNodes.length ? <ul>{kidNodes}</ul> : null}
      </li>
    );
  };

  return (
    <div className="km-ol">{filterBar}
      <ul>
        {onlyUnfinished ? renderFiltered(root) : (renderNode(root) ?? <li>{emptyText}</li>)}
      </ul>
    </div>
  );
}
