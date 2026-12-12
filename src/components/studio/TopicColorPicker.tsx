import {TOPIC_COLOR_IDS, type TopicColor} from "@/lib/topic-color";
interface Props { labels: Record<TopicColor, string>; value: TopicColor | null; noneLabel: string; locked?: boolean; onPick: (id: TopicColor) => void; onRemove: () => void; applyBranchLabel?: string; onApplyBranch?: () => void; }
export function TopicColorPicker({ labels, value, noneLabel, locked = false, onPick, onRemove, applyBranchLabel, onApplyBranch }: Props) {
  return (<div className="km-colorpicker"><div className="km-iconrow" role="radiogroup">
    {TOPIC_COLOR_IDS.map((id) => (
      <button key={id} type="button" role="radio" aria-checked={(value ?? "neutral") === id} className={(value ?? "neutral") === id ? "on" : ""} data-topic-color={id} aria-label={labels[id]} title={labels[id]} disabled={locked} onClick={() => onPick(id)}>
        <span aria-hidden="true" className="km-topiccolor-dot" data-topic-color={id} /> {labels[id]}
      </button>))}
  </div>
  <button type="button" className={`km-iconnone${value === null ? " on" : ""}`} aria-pressed={value === null} disabled={locked} onClick={onRemove}>{value === null ? "✓ " : ""}{noneLabel}</button>{applyBranchLabel && onApplyBranch ? <button type="button" className="km-colorpicker-branch" disabled={locked || value === null} onClick={onApplyBranch}>{applyBranchLabel}</button> : null}</div>);
}
export default TopicColorPicker;
