import type { TopicShape } from "@/lib/types";
import { TOPIC_SHAPE_IDS } from "@/lib/types";

interface Props {
  labels: Record<TopicShape, string>;
  value: TopicShape | null;
  noneLabel: string;
  locked?: boolean;
  onPick: (id: TopicShape) => void;
  onRemove: () => void;
}

export function ShapePicker({ labels, value, noneLabel, locked = false, onPick, onRemove }: Props) {
  return (
    <div className="km-shapepicker">
      <div className="km-iconrow" role="radiogroup">
        {TOPIC_SHAPE_IDS.map((id) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={value === id}
            className={value === id ? "on" : ""}
            aria-label={labels[id]}
            title={labels[id]}
            disabled={locked}
            onClick={() => onPick(id)}
          >
            <span aria-hidden="true" className={`km-shapesample km-shapesample--${id}`} /><span className="km-pickerlab">{labels[id]}</span>
          </button>
        ))}
      </div>
      <button type="button" className="km-iconnone" disabled={locked || value === null} onClick={onRemove}>
        {noneLabel}
      </button>
    </div>
  );
}
