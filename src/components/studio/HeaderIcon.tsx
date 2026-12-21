"use client";

import type { CloudStatus } from "@/lib/cloud-status";

export type HeaderIconId = "burger" | "rail" | "guide" | "focus" | "more" | "more-horizontal" | "lock" | "unlock" | "cloud" | "trash" | "display" | "search" | "present" | "expand" | "collapse" | "book" | "speaker" | "share" | "image" | "fileDoc" | "folder" | "template" | "text";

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
      ) : id === "display" ? (
        <>
          <path d="M4 8.5h16M4 15.5h16" />
          <circle cx={9} cy={8.5} r={2.2} fill="var(--paper, #fff)" />
          <circle cx={15} cy={15.5} r={2.2} fill="var(--paper, #fff)" />
        </>
      ) : id === "search" ? (
        <>
          <circle cx={10.5} cy={10.5} r={5.5} />
          <path d="M14.8 14.8 L20 20" />
        </>
      ) : id === "present" ? (
        <>
          <rect x={4} y={5} width={16} height={11} rx={1.5} />
          <path d="M10.5 8.8 L15 10.6 L10.5 12.4 Z" fill="currentColor" stroke="none" />
          <path d="M12 16 L12 19 M8.5 20 L15.5 20" />
        </>
      ) : id === "expand" ? (
        <path d="M9 4 L4 4 L4 9 M15 4 L20 4 L20 9 M20 15 L20 20 L15 20 M9 20 L4 20 L4 15" />
      ) : id === "collapse" ? (
        <path d="M13 5 L19 5 L19 11 M19 13 L19 19 L13 19 M11 19 L5 19 L5 13 M5 11 L5 5 L11 5" />
      ) : id === "book" ? (
        <>
          <path d="M5 4 a2 2 0 0 1 2 -1.8 h12 V19 L7 16.6 a2 2 0 0 0 -2 1.4 Z" />
          <path d="M5 18 V7.5" />
        </>
      ) : id === "speaker" ? (
        <>
          <path d="M4 10 L9 10 L14 5.5 L14 18.5 L9 14 L4 14 Z" fill="currentColor" stroke="none" />
          <path d="M16.5 9.5 a4 4 0 0 1 0 5 M19 7 a7.4 7.4 0 0 1 0 10" />
        </>
      ) : id === "share" ? (
        <>
          <circle cx={6} cy={12} r={2.4} />
          <circle cx={17} cy={5.5} r={2.4} />
          <circle cx={17} cy={18.5} r={2.4} />
          <path d="M8.2 10.8 L14.8 6.7 M8.2 13.2 L14.8 17.3" />
        </>
      ) : id === "image" ? (
        <>
          <rect x={4} y={5} width={16} height={14} rx={1.5} />
          <circle cx={9} cy={10} r={1.6} />
          <path d="M5 17 L10 12.5 L13.5 15.5 L16 13.5 L19 16.5" />
        </>
      ) : id === "fileDoc" ? (
        <>
          <path d="M7 3.5 L14 3.5 L18 7.5 L18 20.5 L7 20.5 Z" />
          <path d="M14 3.5 L14 7.5 L18 7.5" />
        </>
      ) : id === "folder" ? (
        <path d="M4 7 a1.5 1.5 0 0 1 1.5 -1.5 H9 l2 2.5 h7.5 A1.5 1.5 0 0 1 20 9.5 v8 A1.5 1.5 0 0 1 18.5 19 H5.5 A1.5 1.5 0 0 1 4 17.5 Z" />
      ) : id === "template" ? (
        <>
          <rect x={4} y={4.5} width={16} height={15} rx={1.5} />
          <path d="M4 10 L20 10 M10 10 L10 19.5" />
        </>
      ) : id === "text" ? (
        <path d="M5 19 L12 5.5 L19 19 M7.4 14.5 L16.6 14.5" />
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
      ) : id === "more-horizontal" ? (
        <>
          <circle cx={5} cy={12} r={1.8} fill="currentColor" stroke="none" />
          <circle cx={12} cy={12} r={1.8} fill="currentColor" stroke="none" />
          <circle cx={19} cy={12} r={1.8} fill="currentColor" stroke="none" />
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
