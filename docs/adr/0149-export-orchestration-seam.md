# 0149 — Export orchestration seam

## Portable core
One adapter (`src/lib/export-orchestrate.ts`) takes a view snapshot
(MapState + lang, layout, easyRead/clean, stored depth, hull toggle,
preset) and owns option assembly for PNG, map PDF and outline PDF:
palette from the active preset (ADR 0102), ADR 0145's clean-mode
pinning of the depth cap to Đầy đủ, `showSecond` (hidden in Easy Read,
shown above level 1 otherwise), media-image loading inputs, filename
slugging/stamping, and the browser download trigger. Renderers
(`export-image`, `export-pdf`, `outline-export`) stay pure behind it;
the studio handlers shrink to intent calls. Outputs (filenames,
content) are unchanged.

## Platform adapters
Only the download trigger and PNG canvas rasterisation touch the DOM,
inside the adapter. Media byte/DataURL loading stays lazy via
`node-image` dynamic imports.
