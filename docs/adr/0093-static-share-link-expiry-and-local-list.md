# 0093. Static share links gain an in-payload expiry, a local list of created links, and a ranked share menu — server-required sharing stays parked

Status: Proposed (PO decision, 2026-12-10). ADR only; no code in this change. Supersedes the "deliberately no expiry" clause of ADR 0037; everything else in ADR 0037 (fragment-only payload, text-only content, 8,000-char cap, read-only open) stands.

## Context

Kwanmind already has three no-server ways to share a Bản đồ, all in the "Chia sẻ và xuất bản" card (`src/components/studio/JsonPanel.tsx:511-550`):

1. **Read-only link** — `#map=` + base64url(deflate(JSON)), built by `encodeShareFragment` (`src/lib/share-link.ts:108`), capped at `SHARE_MAX_CHARS = 8000` (`src/lib/share-link.ts:10`); past the cap creation fails and the card points at the page export instead (`src/components/studio/JsonPanel.tsx:518-531`).
2. **Read-only self-contained page** — one `.html` file from `share-view` (ADR 0043), the fallback when a link is too long.
3. **Published page** — full interactive self-contained `.html` from `publish-web` (ADR 0044), hostable anywhere, never auto-pushed.

ADR 0037 deliberately gave the link **no expiry and no revocation**, saying a fake `exp` would be cosmetic, and `GLOSSARY.md:343-347` records "it has no expiry and cannot be revoked" plus *Avoid: link hết hạn (no expiry exists)*. The PO now reverses that one clause: senders want links that stop being honoured after a chosen time and want to see/manage the links they created — without any server, because the app is static (ADR 0030/0044) and anything server-required (live collaborative viewing, `GLOSSARY.md:346`; true revocation, short links, view counts per ADR 0037) stays parked.

## Decision

1. **Expiry lives inside the payload.** The share payload (`buildSharePayload`, `src/lib/share-link.ts:30`) gains an optional `exp` (epoch ms) chosen by the sender at creation (e.g. 1 day / 7 days / 30 days / never). `payloadToState`/`decodeShareFragment` (`src/lib/share-link.ts:51,138`) reject an expired payload with a distinct "link hết hạn / link expired" state in the read-only view, instead of opening it. Old links without `exp` keep opening as today (no behaviour change for links already sent).
2. **Expiry is honoured by the receiving app, not enforced by a server — UI wording must say so.** There is still no server, so a recipient who copies the payload can bypass `exp` with a modified client, and a sent link can never be truly revoked. Creation copy says the link "hết hạn sau …" as the sender's chosen limit the app respects; it must never promise revocation or access control. This knowingly accepts ADR 0037's "cosmetic" objection in exchange for the sender-chosen limit recipients see honoured — the PO trade-off is recorded here rather than rediscovered.
3. **Created links are listed locally.** Creating a link records an entry on that device only (map title, created date, chosen expiry, the link string), shown in the share card so the sender can re-copy it, see which entries are expired, and remove an entry. Removing an entry only tidies this device's list; copy must not claim it invalidates copies already sent. The list never syncs and records nothing about who opened a link.
4. **The three no-server ways are ranked in the card, in this order, each with its one-line consequence (ADR 0078 pattern):**
   - **Liên kết chỉ-đọc (link)** — first choice for one recipient, quickest; capped at 8,000 chars (`src/lib/share-link.ts:10`); with expiry per Decision 1; text only.
   - **Trang chia sẻ chỉ-đọc (read-only page, ADR 0043)** — when the link is too long; a file the sender carries; recipient needs no Kwanmind.
   - **Trang xuất bản tĩnh (published page, ADR 0044)** — when the recipient should interact (checks, definitions, speech) or the sender will host it; still a downloaded file, never auto-pushed.
   Current surfaces already follow this order (`src/components/studio/JsonPanel.tsx:515-550`); this ADR makes the ranking and the "no server needed for any of the three" fact explicit in the card heading copy.
5. **Out of scope — anything requiring a server stays parked:** true revocation, short links, view/open counting, password-protected links, and live collaborative viewing (`GLOSSARY.md:346`). If ever wanted, they need a separate backend ADR (ADR 0037 named ADR 0018/0026 territory); they must not be bolted onto the fragment.
6. **Glossary follow-up (implementation PR):** update **Liên kết chỉ-đọc** (`GLOSSARY.md:343`) — links created after this change may carry an app-honoured `exp`; drop *Avoid: link hết hạn* for those links while keeping "cannot be revoked" and "anyone with the link can read it" (before expiry).

## Consequences

- Senders get the expiry limit and the manageable local list they asked for, with zero server and zero change to the static deploy (ADR 0030).
- Expiry is bypassable by a determined recipient (Decision 2) — accepted and disclosed; never market links as controlled access.
- Payload grows by one field; the 8,000-char cap and the too-long fallback to the read-only page (ADR 0043) are unchanged.
- ADR 0037's other clauses (text-only payload, no Tiến độ/voice/keys, read-only open, explicit "Lưu bản vào Thư viện") are untouched.
- No code in this PR. Implementation (payload `exp`, expired state, local list UI, glossary edit) is a follow-up PR citing this ADR.
