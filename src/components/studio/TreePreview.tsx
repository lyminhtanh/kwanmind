"use client";

import type { PreviewLine } from "@/lib/templates/templates";

/** Read-only reduced tree preview (first ~20 nodes, depth-first) shared by the
 *  template picker and the external-AI preview. Indentation uses design tokens only. */
export function TreePreview({
  lines,
  moreLabel,
  testId,
}: {
  lines: PreviewLine[];
  moreLabel?: string;
  testId?: string;
}) {
  if (!lines.length) return null;
  return (
    <ul
      data-tree-preview={testId ?? "true"}
      style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "var(--space-xs)" }}
    >
      {lines.map((l, i) => (
        <li
          key={i}
          style={{
            paddingInlineStart: `calc(var(--space-md) * ${l.depth})`,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {l.text}
        </li>
      ))}
      {moreLabel ? <li style={{ color: "var(--muted)" }}>{moreLabel}</li> : null}
    </ul>
  );
}
