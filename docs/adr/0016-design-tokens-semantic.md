# Design tokens are semantic and single-sourced.

Kwanmind keeps the ADR 0005 mint (#1C9C85 light, #6EE7CF dark) as primitives; components consume semantic tokens (bg/surface/ink/muted/line/accent/danger/success) and component tokens (spacing, radius, text, shadow), never raw hex or odd px. The four canvas palettes are single-sourced for screen, PNG and PDF export and guarded by a parity test. The Kwantalk warm paper and deep-green accent were rejected to preserve the audited 7:1 text pairs.
