---
name: kwanmind-map
description: Create a Kwanmind mind map from a PDF, URL, notes, or other source material, as a single MindmapFile JSON block to import in Kwanmind. Use when the user asks to turn material into a Kwanmind map, mind map JSON, or importable Kwanmind file.
---

# Kwanmind map

Return **exactly one** ```json code block containing a Kwanmind `MindmapFile`. No preamble, no explanation, no trailing text.

## Schema

```json
{
  "title": { "vi": "…", "en": "…" },
  "langs": ["vi", "en"],
  "root": {
    "t": { "vi": "Chủ đề gốc", "en": "Root topic" },
    "d": { "vi": "Định nghĩa ngắn", "en": "Short definition" },
    "l": 1,
    "c": [
      { "t": { "vi": "Nhánh con", "en": "Child branch" }, "l": 2, "c": [] }
    ]
  }
}
```

## Hard rules

- `langs` lists every language key used. Use `["vi"]` for Vietnamese-only, or `["vi","en"]` with **both** keys in every `t`/`d`. Never use a language key not declared in `langs`.
- Root is `l: 1`; children increment the level; maximum level is 3. `c` is the children array (empty `[]` for leaves).
- Every topic needs `t`. Topics below level 3 should have a short `d` (definition) in every declared language.
- Limits: at most 60 topics, each `t` ≤ 120 characters, each `d` ≤ 600 characters, depth ≤ 3. For longer material, ask for / produce separate map files per chapter instead of one huge JSON.
- Optional fields only from these sets: `i` (icon), `u` (external http/https URL), `s` (`rounded` | `rect` | `pill`), `col` (`mint` | `blush` | `lavender` | `horn` | `neutral`), `due` (`YYYY-MM-DD`). Never invent other attributes.
- **Never** emit `im` or `at` (images/attachments need real bytes/hashes).
- Output only the JSON block. If you cannot produce valid JSON, say so in plain text instead of emitting broken JSON.
- Do not output a `#map=` share link — chat models cannot deflate/base64url-encode reliably. The JSON file is the import format.
