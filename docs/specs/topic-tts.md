# Spec — Giọng đọc Chủ đề (Topic read-aloud, ADR 0045)

## Behaviour
- Lazy `tts` package (registry, chunk `feature-tts`), off by default; chunk SEL/Giọng only downloads on enable.
- Button: icon-only speaker in the Ngăn chi tiết header (next to close), visible only when the package is loaded and `speechSynthesis` exists. Palette command "Đọc Chủ đề" / "Read topic aloud".
- Reads the selected Chủ đề's subtree in preorder, each node one utterance, primary/current display language via `map.topicText`.
- Voice: exact lang → prefix → browser default; no match → one `notify`, no wrong-language speech, no picker in v1.
- Stop: press again, change selection, lock, start presentation, close panel, disable package.
- No audio stored; settings namespace `kwanmind.tts.v1`; map file untouched.

## Acceptance
- Unit: voice picking + queue toggle/cancel semantics (`src/features/tts/engine.test.mjs`).
- E2E: fake `speechSynthesis` injected; enabling TTS shows the button, clicking speaks preorder subtree, clicking again cancels; chunk absent from first load.
- Gates: lint, typecheck, unit, e2e subset, build; live page 200.
