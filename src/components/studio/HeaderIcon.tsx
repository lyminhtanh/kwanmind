"use client";

export type HeaderIconId = "library" | "rail" | "guide" | "focus" | "more" | "lock" | "unlock";

export function HeaderIcon({ id, size = 20 }: { id: HeaderIconId; size?: number }) {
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
      {id === "library" ? (
        <>
          <path d="M3 19 L21 19" />
          <rect x={4} y={6} width={4} height={13} rx={1} />
          <rect x={10} y={4} width={4} height={15} rx={1} />
          <rect x={16} y={7} width={4} height={12} rx={1} />
        </>
      ) : id === "rail" ? (
        <>
          <rect x={3} y={4.5} width={18} height={15} rx={2} />
          <path d="M15 4.5 L15 19.5" />
          <path d="M16.8 9.5 L19.4 9.5" />
          <path d="M16.8 12.5 L19.4 12.5" />
        </>
      ) : id === "guide" ? (
        <>
          <path d="M9.2 8.8 a2.8 2.8 0 1 1 4.1 2.4 c-.9.4-1.3 1.1-1.3 2 v.6" />
          <circle cx={12} cy={17.3} r={1.4} fill="currentColor" stroke="none" />
        </>
      ) : id === "focus" ? (
        <path d="M4 9 L4 4 L9 4 M15 4 L20 4 L20 9 M20 15 L20 20 L15 20 M9 20 L4 20 L4 15" />
      ) : id === "lock" ? (
        <>
          <path d="M8 10 V7 a4 4 0 0 1 8 0 V10" />
          <rect x={5} y={10} width={14} height={10} rx={2} fill="currentColor" stroke="none" />
        </>
      ) : id === "unlock" ? (
        <>
          <path d="M8 10 V7 a4 4 0 0 1 7.8 -1.4" />
          <rect x={5} y={10} width={14} height={10} rx={2} />
        </>
      ) : (
        <>
          <circle cx={5} cy={12} r={1.8} fill="currentColor" stroke="none" />
          <circle cx={12} cy={12} r={1.8} fill="currentColor" stroke="none" />
          <circle cx={19} cy={12} r={1.8} fill="currentColor" stroke="none" />
        </>
      )}
    </svg>
  );
}
