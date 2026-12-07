import { TOPIC_ICON_PATHS, type TopicIconId } from "@/lib/topic-icon-paths";

export function TopicIcon({ id, size = 16 }: { id: TopicIconId; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable={false}
    >
      {TOPIC_ICON_PATHS[id].map((seg, i) => (
        <path
          key={i}
          d={seg.d}
          fill={seg.filled ? "currentColor" : "none"}
          stroke={seg.filled ? "none" : "currentColor"}
        />
      ))}
    </svg>
  );
}
