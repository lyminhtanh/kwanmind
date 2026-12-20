# 0156 — Keep the minimap off content at any zoom (unlimited-canvas placement)

The minimap is a read-only orientation chrome overlaid on the canvas. On an
unlimited canvas it must never cover a topic, at any zoom, on any form factor.

Placement (replaces the blunt "hide at maximum zoom" rule):
1. Compute the minimap's screen rect at the top-right corner (default design).
2. If it intersects any visible topic's screen rect, try the top-left corner.
3. On narrow mobile the left corner is reserved for breadcrumbs/chrome, so only
   the right corner is tried there.
4. Hide the minimap only when no corner clears every visible topic.

Node occlusion (`visibility: hidden` under the minimap) is removed: content is
never hidden to make room for chrome. The minimap adapts to the content instead.

This amends the mobile overlay placement in ADR 0104 and supersedes the
"hide at MANUAL_MAX_ZOOM" rule in ADR 0156's earlier version.
