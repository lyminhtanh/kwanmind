# Topic attachments: metadata in the File, blobs in the device media store

A Chủ đề may carry up to 10 file attachments (PO decisions #1/#2/#4 adapted
to the real Kwanmind model, ADR 0038 precedent): images
(PNG/JPEG/WebP) and PDF only. Liên kết ngoài (ADR 0032, field `u`) remains
the separate URL attachment kind; exe/zip/script/audio/video are out.

Metadata lives in the File bản đồ as additive field `at`, an array of
`{i, r, k, n, m, b, h, c?}` = attachmentId, relative blob ref
(`att-<hash16>.<ext>`), kind, display name, mime, bytes, SHA-256,
createdAt. No base64 ever enters File JSON (ADR 0018 record limits).
Limits: ≤10 MB/file, ≤10/Chủ đề, ids unique per Chủ đề. Invalid entries
(bad ref/hash, oversize, unknown mime, kind mismatch, duplicates, past
the cap) are dropped on import and reported (`skippedAttachments`);
the map still loads.

Blob storage follows Ảnh trong node (ADR 0038), NOT the PO's Drive/Worker
sketch: Kwanmind has no cloud blob channel for images, so attachments
copy into the same device media store (IndexedDB `kwanmind-media`,
`src/lib/node-image.ts` `storeAttachment`, shared `putMedia`/`getMedia`/
`deleteMedia`). Originals are stored as picked — no resize/re-encode
(PDF cannot be; image attachments keep original bytes, unlike the node
image strip which is a resized JPEG). EXIF stripping is therefore NOT
claimed for attachments. Sync carries metadata with the File (like `im`);
blobs do not sync — a device without the blob shows the file name with
"not on this device", never a fetch. This deviates deliberately from PO
#7 (per-blob cloud sync) until a cloud blob backend exists for images.

**Budget/privacy/export.** The map media budget stays 50 MB shared
(images + attachments, `mediaOverBudget` warning, no hard block) — the
PO's 600 MB audio budget does not exist in Kwanmind. Attachments are
private by construction: device-local only, never in share links
(ADR 0037 text-only), never fetched from a URL. File JSON export carries
metadata only (no opt-in zip in v1 — no zip channel exists for images
either). OPML export writes only `attachmentRefs` (comma-joined relative
refs), mirroring `imageRef`; OPML import leaves attachments empty.
Preview: images show a thumbnail in the Ngăn chi tiết; PDF/images open
via the object URL (system viewer/download) — no in-app PDF renderer.

Status: accepted (PO decision, implemented with this ADR).
