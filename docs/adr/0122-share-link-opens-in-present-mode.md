# Share links open into Present mode first

Amendment to ADR 0037 (read-only Bản đồ share link in the URL fragment) and ADR 0093 (app-honoured expiry + local sender list). The sender side is unchanged: "Create read-only link" still mints `#map=<base64url(deflate(JSON))>` with the same payload, cap, and optional `exp`, and the recipient still gets no editing rights over anything but their own saved copy.

Recipient behaviour: opening a valid, unexpired link lands the recipient in **Present mode** (the app's existing full-screen presentation flow) over the decoded shared map — presented from the payload itself, never from the recipient's own active Bản đồ. This is the first thing a recipient sees; there is no auto-saved copy and no unlocked editing. Android/browser fullscreen on auto-enter is best-effort (no user gesture on load, so the browser may refuse); the in-app presentation stage is the silent fallback, exactly as for the Present button.

Exiting Present returns to the pre-0122 read-only shared view: banner, provenance line, and the explicit "Lưu bản vào Thư viện" / "Save a copy to Library" button, unchanged. Auto-present fires **once per page load** (ref guard, `shouldAutoPresentSharedMap` in `src/lib/presentation.ts`): exiting Present never pulls the recipient back in. A page reload while `#map=` is still in the URL re-enters Present (a fresh load is a fresh first open) — that is the decided behaviour; the fragment is only stripped when the recipient explicitly saves a copy, as before.

Expired and invalid links never enter Present: they keep the current error screens ("Liên kết đã hết hạn" / damaged-link message) and save nothing. Expiry remains app-honoured only (ADR 0093 Decision 2), and Presentation remains read-only by construction (it walks a frozen snapshot).

Status: accepted (implemented with this ADR; replaces the superseded editable-copy direction, which was never merged).
