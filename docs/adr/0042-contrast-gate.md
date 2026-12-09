# Contrast gate: 7:1 for readable text, 3:1 for meaningful non-text

PO audit of every theme found light `--accent` (#1c9c85) at 3.42:1 on `--bg`
(2.97:1 on `--chip`) — below even 4.5:1 — wherever it is used as text (badge),
and dark/`contrast` `--danger` at 6.49:1 / 6.85:1 on `--chip`. Custom styles
were only blocked below 4.5:1 and stored styles were never re-validated, so a
theme or palette change could silently drop readable text below the UX-1
standard. Decision: (1) darken light mint to `#07594a` and lighten dark danger
to `#ff8a7d` so every text pair (ink/muted/danger/success/accent/on-accent/
on-accent-soft on bg/surface/chip/accent) reaches ≥7:1 in light, dark and
contrast, keeping the mint hue; warm edge/c97622 fixes the one non-text pair
below 3:1. (2) Custom-style gate rises from 4.5:1 to 7:1: the editor blocks
saving below 7:1, and `createCustomStyle`/`updateCustomStyle`/`parseCanvasStyles`
refuse or drop stored palettes below 7:1 so legacy localStorage data cannot
bypass it. (3) `src/lib/contrast.test.mjs` parses `tokens.css` and asserts
≥7:1 text / ≥3:1 non-text (edge/root/progress) on nodeBg and stageBg for mono
and sky/warm/night, so CI blocks regressions. Exceptions kept and recorded
here: disabled buttons (WCAG-exempt, opacity dimming) and the decorative
`--line` separator (1.25:1, no meaning carried) are not gated.
