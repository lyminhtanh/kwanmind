"use client";

import type { CloudStatus } from "@/lib/cloud-status";

export type HeaderIconId = "burger" | "rail" | "guide" | "focus" | "more" | "lock" | "unlock" | "cloud" | "trash";

export function HeaderIcon({ id, size = 20, cloudState = "unlinked" }: { id: HeaderIconId; size?: number; cloudState?: CloudStatus }) {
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
      {id === "burger" ? (
        <>
          <path d="M4 7h16" />
          <path d="M4 12h16" />
          <path d="M4 17h16" />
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
      ) : id === "cloud" ? (
        <>
          <path d="M7 18.5 h9.8 a3.9 3.9 0 0 0 .3-7.78 A5.4 5.4 0 0 0 6.8 12 a3.4 3.4 0 0 0 .2 6.5 Z" />
          {cloudState === "clean" ? <path d="M15.2 19.6 l1.9 1.9 l3.4-4" /> : null}
          {cloudState === "dirty" ? <circle cx={18.4} cy={6.8} r={2.1} fill="currentColor" stroke="none" /> : null}
          {cloudState === "saving" ? <path className="km-cloudspin" d="M18.6 3.2 a3.1 3.1 0 1 1 -2.2 2.9" /> : null}
          {cloudState === "failed" ? <path d="M16.6 16.4 l4.2 4.2 M20.8 16.4 l-4.2 4.2" /> : null}
          {cloudState === "unsupported" || cloudState === "relogin" ? <path d="M4.6 19.4 L19.4 4.6" /> : null}
        </>
      ) : id === "trash" ? (
        <>
          <path d="M4 7h16" />
          <path d="M9.5 7 V4.5 h5 V7 M6.5 7 l.8 12.2 a1.5 1.5 0 0 0 1.5 1.3 h6.4 a1.5 1.5 0 0 0 1.5-1.3 L17.5 7 M10 11 v5.5 M14 11 v5.5" />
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
