"use client";

// Client adapter (ADR 0099): feeds Next error boundaries into the portable
// telemetry core. The endpoint comes from NEXT_PUBLIC_TELEMETRY_URL (the
// owner's Worker, see telemetry/README.md); unset = reporting disabled,
// which matches the default-OFF consent posture.

import { useEffect } from "react";
import { buildErrorEvent, reportError } from "@/lib/telemetry";

const ENDPOINT = (
  typeof process !== "undefined" ? process.env.NEXT_PUBLIC_TELEMETRY_URL ?? "" : ""
).replace(/\/$/, "");

export function reportClientError(error: unknown, route?: string): void {
  if (!ENDPOINT) return;
  const lang =
    typeof document !== "undefined" && document.documentElement.lang === "en" ? "en" : "vi";
  const event = buildErrorEvent({
    error,
    route: route ?? (typeof window !== "undefined" ? window.location.pathname : "/"),
    buildId: typeof process !== "undefined" ? process.env.NEXT_PUBLIC_BUILD_ID ?? "" : "",
    release: typeof process !== "undefined" ? process.env.NEXT_PUBLIC_RELEASE ?? "" : "",
    lang,
  });
  void reportError(event, { endpoint: ENDPOINT });
}

export function TelemetryErrorReporter({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    reportClientError(error);
  }, [error]);
  return null;
}
