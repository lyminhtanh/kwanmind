"use client";

import { STR } from "@/components/studio/strings";
import { TelemetryErrorReporter } from "@/lib/telemetry-client";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = STR.vi;
  return (
    <main
      style={{
        background: "var(--bg)",
        color: "var(--ink)",
        fontFamily: "var(--font-sans, system-ui, sans-serif)",
        minHeight: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "var(--space-md)",
      }}
    >
      <TelemetryErrorReporter error={error} />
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
        <div style={{ display: "flex", gap: "var(--space-sm)", flexWrap: "wrap" }}>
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
          <a
            href="./"
            style={{
              color: "var(--accent)",
              minHeight: "48px",
              display: "inline-flex",
              alignItems: "center",
            }}
          >
            {t.errorHome}
          </a>
        </div>
      </section>
    </main>
  );
}
