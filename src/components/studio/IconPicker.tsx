import { TOPIC_ICON_IDS, type TopicIconId } from "@/lib/topic-icon-paths";
import { TopicIcon } from "./TopicIcon";

interface Props {
  labels: Record<TopicIconId, string>;
  value: TopicIconId | null;
  noneLabel: string;
  onPick: (id: TopicIconId) => void;
  locked?: boolean;
  onRemove: () => void;
}

export function IconPicker({ labels, value, noneLabel, locked = false, onPick, onRemove }: Props) {
  return (
    <div className="km-iconpicker">
      <div className="km-iconrow" role="group">
        {TOPIC_ICON_IDS.map((id) => (
          <button
            key={id}
            type="button"
            className={value === id ? "on" : ""}
            aria-label={labels[id]}
            title={labels[id]}
            aria-pressed={value === id}
            disabled={locked}
            onClick={() => onPick(id)}
          >
            <span aria-hidden="true">
              <TopicIcon id={id} size={20} />
            </span>
            <span className="km-pickerlab">{labels[id]}</span>
          </button>
        ))}
      </div>
      <button type="button" className="km-iconnone" disabled={locked || value === null} onClick={onRemove}>
        {noneLabel}
      </button>
    </div>
  );
}
