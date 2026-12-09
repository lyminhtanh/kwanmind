# Node images: copy into the device media store, keep only a relative ref in the File

A Chủ đề may carry at most one image (v1), sourced only from the device
file picker / camera — never an external URL (a hot-linked URL breaks
offline use, leaks viewer tracking, and can change silently). The app
copies the file into its own media store and the File bản đồ keeps only a
relative ref plus integrity/size metadata:

```json
"im": { "r": "img-<hash16>.jpg", "h": "<sha256 hex>", "b": 120000, "w": 800, "ht": 600, "m": "image/jpeg" }
```

No base64 ever enters the File JSON. On import, an `im` value that is not
a bare relative filename, has a bad hash, exceeds 2 MB, exceeds a 1600px
longest edge, or is not JPEG/WebP is dropped and reported
(`skippedImages`), and the map still loads.

**Storage adapter (browser v1).** Kwanmind has no server media store yet,
so the copy lives in IndexedDB (`kwanmind-media`/`images`, keyed by ref)
behind `src/lib/node-image.ts` (`putMedia`/`getMedia`/`deleteMedia`).
That module is the seam: a future Flutter/Swift or cloud-blob backend
(ADR 0018-style separate blob channel, never the text-sync JSON) swaps
the adapter and keeps the same `NodeImageRef` in the File. Importing a
File on a device without the blob shows the node without a thumbnail —
never an error, never a remote fetch.

**Resize on attach.** The picked file is decoded to a bitmap, scaled to a
≤1600px longest edge, and re-encoded as JPEG quality 0.82 through canvas.
Re-encoding strips EXIF/GPS by construction. A result still over 2 MB is
rejected with a warning. One image per node in v1; the map-level media
budget is 50 MB with a warning past it (`mediaOverBudget`), not a hard
block.

**Interchange.** OPML export writes only an optional `imageRef`
attribute (the relative name); the file bytes never travel in OPML, and
OPML import leaves nodes imageless. PNG export embeds the resized image
as a 64px strip at the top of its node; PDF export embeds the same JPEG
bytes with pdf-lib. Those exports are the sharing channel for images.

Status: accepted (PO decision, implemented with this ADR). Supersedes the
park recommendation in the PO note that preceded it: the user unparked
node images for v1, so this ADR records the implement-now decision with
the same constraints.
