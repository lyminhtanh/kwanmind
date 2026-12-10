# External AI prompt + skill import (ADR 0065)

## Goal
Let users make a Kwanmind map with an outside AI chat/agent and import it in one click, without Kwanmind sending anything anywhere.

## Deliverables
- `public/prompts/kwanmind-map/SKILL.md` — Claude Skills format (`name: kwanmind-map`), schema rules, limits (≤60 topics, depth ≤3, `t`≤120, `d`≤600), forbidden `im`/`at`, single-JSON-block output, reduced example from `SAMPLE_FILE`.
- `public/prompts/prompt-vi.txt`, `prompt-en.txt` — short paste-in-chat prompts with the same rules.
- JsonPanel card "Tạo bằng AI ngoài / Create with external AI" (after File card, before Cloud): download SKILL.md, copy prompt (UI language shown; other language one toggle away), paste JSON **or** choose a `.json` file → preview (title + topic count, or parser error) → "Lưu vào Thư viện" creates a new library map. Never replaces the current map, never auto-saves.
- Privacy copy both ways: app sends nothing; whatever is pasted into the external platform (incl. PDFs) lives on that platform's servers — Kwanmind neither sees nor keeps it.

## Non-goals
No `#map=` output promised to external AI (ADR 0037 cap + no deflate in plain chat). OPML stays the third fallback (ADR 0029). Guide Worker unchanged (ADR 0017). No new server, no schema change.
