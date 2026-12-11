// Pure derivation of the header cloud state (PO-DR2/PO-DR2-2). The caller
// passes the current serialised map computed once for the render; this
// module never serialises again and knows nothing about File System Access
// or the Drive REST API — both are adapters behind the same link record.

export type CloudBackendKind = "fsa" | "drive" | "folder";
export type CloudLastErrorKind = "error" | "relogin" | null;
export type CloudStatus = "unlinked" | "clean" | "dirty" | "saving" | "failed" | "unsupported" | "relogin" | "newer";

export interface CloudStatusRecord {
  backend?: CloudBackendKind;
  content: string;
}

export interface CloudStatusInput {
  /** Whether the active record's backend can be used here at all. */
  supported: boolean;
  rec: CloudStatusRecord | null;
  /** `serializeMap(session.map)`, computed once by the caller. */
  serialized: string;
  saving: boolean;
  lastErrorKind: CloudLastErrorKind;
  /** A stored Google token was dropped by a 401 and sign-in is needed again. */
  relogin: boolean;
  /** ADR 0090 Dec.5: the Drive file differs from this device's trace (another
   * device saved since) and the local copy was not reloaded. Caller-set only. */
  newerOnCloud?: boolean;
}

export function deriveCloudStatus(input: CloudStatusInput): CloudStatus {
  if (input.saving) return "saving";
  if (input.relogin || input.lastErrorKind === "relogin") return "relogin";
  if (!input.supported && !input.rec) return "unsupported";
  if (input.lastErrorKind) return "failed";
  if (!input.rec) return "unlinked";
  if (input.newerOnCloud) return "newer";
  return input.serialized !== input.rec.content ? "dirty" : "clean";
}
