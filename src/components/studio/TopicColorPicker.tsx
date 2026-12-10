import { TOPIC_COLOR_IDS, type TopicColor } from "@/lib/mindmap";
interface Props { labels: Record<TopicColor, string>; value: TopicColor | null; noneLabel: string; locked?: boolean; onPick: (id: TopicColor) => void; onRemove: () => void; }
export function TopicColorPicker({ labels, value, noneLabel, locked = false, onPick, onRemove }: Props) {
  return (<div className="km-colorpicker"><div className="km-iconrow" role="radiogroup">
    {TOPIC_COLOR_IDS.map((id) => (
      <button key={id} type="button" role="radio" aria-checked={(value ?? "neutral") === id} className={(value ?? "neutral") === id ? "on" : ""} data-topic-color={id} aria-label={labels[id]} title={labels[id]} disabled={locked} onClick={() => onPick(id)}>
        <span aria-hidden="true" className="km-topiccolor-dot" data-topic-color={id} /> {labels[id]}
      </button>))}
  </div>
  <button type="button" className={`km-iconnone${value === null ? " on" : ""}`} aria-pressed={value === null} disabled={locked} onClick={onRemove}>{value === null ? "✓ " : ""}{noneLabel}</button></div>);
}
export default TopicColorPicker;
