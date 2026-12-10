# ADR 0067 — Cloud header button always opens the panel; visible word at narrow/mid widths

Status: accepted (2026-12-10). Amends ADR 0064 (cloud short badges) and the
"cloud = icon + dot" parts of ADR 0060/0062.

## Context

Virtual-PO round 24 (non-tech user) could not tell that the bare cloud icon
opens the Cloud panel, and feared pressing it would overwrite the cloud copy.
The fear was accurate: `onCloudPress` saved directly when dirty and opened
the Drive card directly on relogin. The reassuring text lives inside the
panel ("current map is not changed"), which the user never reached.

## Decision

1. **One button = one job: open/toggle the Cloud panel**, in every cloud
   state (dirty and relogin included), from the header button and from the
   ⋯ menu entry (same handler). No direct save, no direct relogin card.
   Saving happens only via the labelled button inside the panel
   ("Lưu lên mây" / "Đồng bộ mây"). While a save is in flight (`saving`)
   the button stays a no-op with `aria-disabled`, as before.
2. **Visible functional word** beside the cloud icon at ≤1100px:
   VI "Mây" / EN "Cloud" (`cloudWord` string), at every width ≤1100px
   including ≤480px, where the button now stays visible (map name shrinks
   first via existing `min-width: 0`). Above 1100px unchanged.
3. **Status text unchanged in placement**: the short badge
   ("Chưa lưu"/"Lỗi lưu"/"Đăng nhập lại") shows only at 900–1100px next to
   the dot (ADR 0064); at ≤899px only the dot — the word "Mây" is the
   functional label, status detail lives in the panel. Clean/unlinked show
   the word "Mây" with no status badge.
4. `aria-label`/`title` keep the full `cloudStatusLabel` (ADR 0048/0062);
   the visible word never replaces the accessible name.

Trade-off accepted: users used to press-cloud-to-save now take one extra
press inside the panel — in exchange, no accidental overwrite, consistent
with ADR 0060's "each button does one job".

## Verification

E2E: header does not overflow at 360/390/480/640/900/1000px; "Mây" visible
≤1100px and hidden above; dirty at 900–1100px shows "Mây" + "Chưa lưu";
pressing the cloud button (header and ⋯) in dirty/relogin states only
opens the panel and saves nothing until the in-panel save button is used.
