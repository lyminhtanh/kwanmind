# OPML is an interchange adapter outside the File bản đồ format

OPML export and import (PO-OP1..OP7) live in `src/lib/opml.ts`, outside
`src/lib/mindmap.ts` and the File bản đồ JSON format (ADR 0003), which
does not change. The adapter walks the tree depth-first, writes topic
text and Definition as `text`/`_note` outline attributes in one chosen
language, and reads other apps' outlines back into a new single-language
Bản đồ in the Thư viện; checkboxes, Tiến độ, Biểu tượng, cross-links and
Mức are not carried. Import uses the browser's DOMParser with size,
entity, node-count and depth limits checked before and during the walk,
and never fetches or executes anything the file names. The string
escaping and tree-walk rules port directly to Flutter/Swift; only
DOMParser is replaced by the platform XML parser there.
