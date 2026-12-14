# 0138 — Easy Read desktop rerun3 residuals (N1/N2/minimap right edge)

Status: Accepted (audit `rerun3/A-desktop`, 2026-12-14). Amends ADR 0136
§2/§3/§6; no state, token or canvas change (minimap gating/pan unchanged). ADR 0131/0133/0136
decisions otherwise stand.

## Evidence

Measured on the running app (1440×900, Easy Read ON, DOM + screenshot): the
guide label itself already computed `white-space:nowrap` one line (45×20px),
but the button was 69×55 because the base `.km-topright > button` rule stacks
children in a column — the "?" icon sat above the word. Trình bày (text-only)
and Xem thêm sized to one row at 48px. The Library short span already computed
`display:none` on desktop; what remained visible was the full label stacked
under the icon, and both spans exist in the accessible subtree.

## Decision

1. **E1 (N1):** ON desktop (≥721px) `.km-guidebtn` is `flex-direction:row`
   with `width:auto`, nowrap label — icon beside the word, one line, pill
   sizes to icon + word, height ≥48px (`--control-min`).
2. **E2 (N2):** ON desktop (≥721px) the Library button is one row (icon +
   full label); `.km-libwrap-short` is `display:none` at ≥721px ON (it only
   shows ≤480px ON per ADR 0136 §3). Exactly one label is visible on desktop;
   the button's `aria-label`/`title` keep the full open/close wording and the
   short span stays `aria-hidden`.
3. **E3 (minimap):** the JS `left` offset accounts for the full rendered
   card width — svg/model width, card chrome (padding+border) and the hint
   line (180px max, hidden ≤560px) — so the right edge lands 16px inside
   the visible stage at any zoom. `.km-minimap` is `box-sizing:border-box`.
   A CSS `right` anchor was rejected: the positioning parent is the canvas
   surface, wider than the viewport when zoomed, so right-anchoring there
   still left the card's right edge outside. Gating and pan logic unchanged
   (ADR 0136 §6).

## Invariants

OFF layout, ≤720px layouts, canvas, nodes, zoom and minimap gating/model
unchanged. No new tokens or colours.
