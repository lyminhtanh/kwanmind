# Read-only Bản đồ share links live entirely in the URL fragment

A Bản đồ can be shared as a read-only link `#map=<base64url(deflate(JSON))>`, encoded/decoded client-side with `CompressionStream`/`DecompressionStream` (no new dependency, no server). The payload (`formatVersion: 1`) holds only text: the map title, languages, Chủ đề text/definitions/parent/level/position/icon/external URL/shape, and Liên kết chéo. It never holds Tiến độ (checkbox `done`), voice, app keys, or cloud links, and saving re-derives an independent Bản đồ — the model is flat nodes, not the nested File bản đồ.

The encoded fragment is capped at 8,000 characters (`SHARE_MAX_CHARS` in `src/lib/share-link.ts`); past the cap creation fails with a message pointing at File bản đồ / OPML export instead of shipping a URL chat tools would truncate. Opening a link is a pure read-only view overlaid on the studio: it never writes to the Thư viện, and only the explicit "Lưu bản vào Thư viện" button creates an independent copy there (the imported-lesson precedent: import only when chosen). Creating a link first shows a privacy warning — anyone with the link can read all text in it.

There is deliberately **no expiry and no revocation**: a static fragment has no server to enforce either, and a fake `exp` field would be cosmetic. The UI says so plainly at creation and in the read-only view. True expiry/revocation, short links, view counts, and two-way sync are parked and need a separate backend decision (ADR 0018/0026 territory) — do not build them on the fragment.

Status: accepted (PO decision, implemented with this ADR).
