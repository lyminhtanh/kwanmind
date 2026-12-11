"use client";

// Root-layout failure boundary (ADR 0099): must render its own <html>/<body>
// because the root layout itself failed. Reports through the same
// consent-first client module; UI copy uses glossary terms + design tokens.

import { useEffect } from "react";
import { STR } from "@/components/studio/strings";
import { buildErrorEvent, reportError } from "@/lib/telemetry";

const ENDPOINT = (
  typeof process !== "undefined" ? process.env.NEXT_PUBLIC_TELEMETRY_URL ?? "" : ""
).replace(/\/$/, "");

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (!ENDPOINT) return;
    const lang = document.documentElement.lang === "en" ? "en" : "vi";
    void reportError(
      buildErrorEvent({
        error,
        route: typeof window !== "undefined" ? window.location.pathname : "/",
        lang,
      }),
      { endpoint: ENDPOINT },
    );
  }, [error]);

  const t = STR.vi;
  return (
    <html lang="vi">
      <body
        style={{
          background: "var(--bg)",
          color: "var(--ink)",
          fontFamily: "var(--font-sans, system-ui, sans-serif)",
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "var(--space-md)",
          margin: 0,
        }}
      >
        <section
          style={{
            background: "var(--surface)",
            border: "1px solid var(--line)",
            borderRadius: "var(--radius-md, 12px)",
            padding: "var(--space-lg)",
            maxWidth: "34rem",
          }}
        >
          <h1 style={{ fontSize: "var(--text-lg)", margin: "0 0 var(--space-sm)" }}>{t.errorTitle}</h1>
          <p style={{ color: "var(--muted)", margin: "0 0 var(--space-md)" }}>{t.errorBody}</p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              background: "var(--accent)",
              color: "var(--on-accent)",
              border: "none",
              borderRadius: "999px",
              padding: "0 var(--space-md)",
              minHeight: "48px",
              font: "inherit",
              cursor: "pointer",
            }}
          >
            {t.errorReload}
          </button>
        </section>
      </body>
    </html>
  );
}
