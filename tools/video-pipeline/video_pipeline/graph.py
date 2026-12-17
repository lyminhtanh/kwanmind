"""LangGraph pipeline (PO §2):
validate_brief -> generate_script -> human_review INTERRUPT ->
validate_script -> plan_capture -> capture_ui (retry<=2/scene) ->
tts_and_captions (retry<=2/scene) -> assemble/render (retry<=1) ->
verify_output -> END. Exhaustion escalates to interrupt, never loops.
"""
from __future__ import annotations

from pathlib import Path
from typing import Any

from langgraph.checkpoint.memory import MemorySaver
from langgraph.graph import END, START, StateGraph
from langgraph.types import interrupt

from .captions import build_srt, total_duration
from .state import (
    Scene,
    VideoPipelineState,
    retries_left,
    bump_retry,
    validate_brief,
    validate_script,
)
from .tts import audio_filename, select_adapter

DEFAULT_SCENES: list[Scene] = [
    {"id": "s0-title", "kind": "title", "narration_vi": "Ý tưởng vừa nảy ra mà không ghi lại là bay mất — tạo Bản đồ đầu tiên của bạn ngay bây giờ.", "ui_action": None, "overlay_text": "Ý tưởng vừa nảy ra là bay mất? Tạo Bản đồ đầu tiên ngay!", "planned_duration_sec": 4.0, "status": "pending", "purpose": "Brand opening, name the task", "callout": "Hook: ý tưởng bay mất", "highlight": None, "push_in": False},
    {"id": "s1-sample", "kind": "ui_capture", "narration_vi": "Đây là nút gốc của Bản đồ mẫu — mọi bản đồ đều bắt đầu từ một nút gốc.", "ui_action": "show_sample_map", "overlay_text": None, "planned_duration_sec": 11.0, "status": "pending", "purpose": "Seeded sample map on screen, never an empty screen", "callout": "① Nút gốc Bản đồ mẫu", "highlight": None, "push_in": True},
    {"id": "s2-create", "kind": "ui_capture", "narration_vi": "Muốn tự tạo? Bấm nút + Bản đồ mới ở đầu panel Thư viện.", "ui_action": "open_library_create", "overlay_text": None, "planned_duration_sec": 11.0, "status": "pending", "purpose": "Library -> create new map button highlighted", "callout": "② + Bản đồ mới", "highlight": None, "push_in": False},
    {"id": "s3-child", "kind": "ui_capture", "narration_vi": "Thấy nút Thêm Chủ đề con chưa? Bấm vào để thêm nhánh đầu tiên.", "ui_action": "add_root_child", "overlay_text": None, "planned_duration_sec": 16.0, "status": "pending", "purpose": "Root edited, first child added via editor button", "callout": "③ Thêm Chủ đề con", "highlight": None, "push_in": False},
    {"id": "s4-rename", "kind": "ui_capture", "narration_vi": "Muốn đặt tên cho dễ nhớ? Gõ tên mới vào ô này rồi bấm Enter.", "ui_action": "rename_map", "overlay_text": None, "planned_duration_sec": 11.0, "status": "pending", "purpose": "Topbar rename in place, Enter saves", "callout": "④ Ô đổi tên", "highlight": None, "push_in": False},
    {"id": "s5-saved", "kind": "ui_capture", "narration_vi": "Thấy chữ Đã lưu ở thanh trên cùng? Bản đồ đã nằm trên máy — mở Kwanmind, tạo bản đồ đầu tiên của bạn ngay.", "ui_action": "show_saved_map", "overlay_text": None, "planned_duration_sec": 8.0, "status": "pending", "purpose": "Saved state chip + finished map proof", "callout": "✓ Đã lưu — tạo ngay!", "highlight": None, "push_in": False},
]


def _workdir(state: VideoPipelineState) -> Path:
    return Path(state.get("workdir") or "out")


def validate_brief_node(state: VideoPipelineState) -> dict[str, Any]:
    errors = validate_brief(state)
    return {"error": "; ".join(errors)} if errors else {}


def generate_script_node(state: VideoPipelineState) -> dict[str, Any]:
    # Batch 1: no LLM call — the bundled sample script (seeded lesson only).
    scenes = [dict(s) for s in DEFAULT_SCENES]
    return {"scenes": scenes, "review_status": "pending"}


def human_review_node(state: VideoPipelineState) -> dict[str, Any]:
    decision = interrupt(
        {
            "type": "human_review",
            "scenes": state.get("scenes", []),
            "instruction": "resume with {action: approve|edit|abort, scenes?: [...]}",
        }
    )
    action = (decision or {}).get("action", "abort")
    if action == "abort":
        return {"review_status": "aborted", "error": "aborted at human_review"}
    out: dict[str, Any] = {"review_status": "approved" if action == "approve" else "edited"}
    if action == "edit" and decision.get("scenes"):
        out["scenes"] = decision["scenes"]
    return out


def validate_script_node(state: VideoPipelineState) -> dict[str, Any]:
    errors = validate_script(state.get("scenes", []))
    return {"error": "; ".join(errors)} if errors else {}


def plan_capture_node(state: VideoPipelineState) -> dict[str, Any]:
    # Phone viewport 390x844 in capture; pillarboxed into 1920x1080 app region at render (ADR 0114).
    return {}


def _escalate(scene_id: str, stage: str, err: Exception) -> dict[str, Any]:
    decision = interrupt(
        {
            "type": "retry_exhausted",
            "scene_id": scene_id,
            "stage": stage,
            "error": str(err),
            "instruction": "resume with {action: skip|abort}",
        }
    )
    return decision or {"action": "abort"}


def capture_node(state: VideoPipelineState) -> dict[str, Any]:
    from .capture import capture_scene

    workdir = _workdir(state)
    base_url = state.get("base_url") or "http://127.0.0.1:3210"
    scenes = [dict(s) for s in state.get("scenes", [])]
    for scene in scenes:
        if scene.get("kind") != "ui_capture":
            scene["status"] = "captured"  # overlay/title need no capture
            continue
        while True:
            try:
                clip, highlight, highlight_at = capture_scene(
                    str(scene.get("ui_action")),
                    workdir / "raw" / scene["id"],
                    base_url,
                )
                scene["highlight"] = highlight
                scene["highlight_at_sec"] = highlight_at
                scene["ui_clip_path"] = str(clip)
                scene["status"] = "captured"
                scene["error"] = None
                break
            except Exception as exc:  # noqa: BLE001 - retry/escalate path
                if retries_left(state, scene["id"], "capture"):
                    bump_retry(state, scene["id"], "capture")
                    continue
                decision = _escalate(scene["id"], "capture", exc)
                if decision.get("action") == "skip":
                    scene["status"] = "skipped"
                    scene["error"] = str(exc)
                    break
                return {"error": f"capture exhausted scene={scene['id']}: {exc}", "scenes": scenes}
    return {"scenes": scenes}


def tts_node(state: VideoPipelineState) -> dict[str, Any]:
    adapter = select_adapter()
    workdir = _workdir(state)
    scenes = [dict(s) for s in state.get("scenes", [])]
    for scene in scenes:
        if scene.get("status") == "skipped":
            continue
        text = str(scene.get("narration_vi") or "").strip()
        if not text:
            continue
        while True:
            try:
                out_wav = workdir / "audio" / audio_filename(str(scene["id"]), adapter)
                dur = adapter.synthesize(text, out_wav)
                scene["audio_path"] = str(out_wav)
                planned = float(scene.get("planned_duration_sec") or 0)
                ha = float(scene.get("highlight_at_sec") or 0)
                # hold image >=1.5x voice AND narration locked to the beat
                # where the anchored element appears on screen
                scene["duration_sec"] = max(dur * 1.5, planned, ha + dur + 2.5)
                scene["error"] = None
                break
            except Exception as exc:  # noqa: BLE001
                if retries_left(state, scene["id"], "tts"):
                    bump_retry(state, scene["id"], "tts")
                    continue
                decision = _escalate(scene["id"], "tts", exc)
                if decision.get("action") == "skip":
                    scene["status"] = "skipped"
                    scene["error"] = str(exc)
                    break
                return {"error": f"tts exhausted scene={scene['id']}: {exc}", "scenes": scenes}
    srt_path = workdir / "captions.srt"
    srt_path.parent.mkdir(parents=True, exist_ok=True)
    srt_path.write_text(build_srt(scenes), encoding="utf-8")
    return {"scenes": scenes, "srt_path": str(srt_path)}


def render_node(state: VideoPipelineState) -> dict[str, Any]:
    from .render import render, render_remotion

    workdir = _workdir(state)
    scenes = state.get("scenes", [])
    # Never render a text-only video for ui_capture scenes (a failed capture
    # must fail loudly, not degrade to title cards).
    missing = [
        s["id"] for s in scenes
        if s.get("kind") == "ui_capture"
        and s.get("status") != "skipped"
        and not (s.get("ui_clip_path") and Path(s["ui_clip_path"]).exists())
    ]
    if missing:
        return {"error": f"render aborted: ui_capture scenes missing clips: {missing}"}
    out_mp4 = workdir / "output.mp4"
    attempts = 0
    while True:
        try:
            if state.get("engine", "remotion") == "remotion":
                render_remotion(scenes, workdir, out_mp4)
            else:
                render(scenes, workdir, Path(state.get("srt_path") or workdir / "captions.srt"), out_mp4)
            return {"output_mp4_path": str(out_mp4)}
        except Exception as exc:  # noqa: BLE001
            bump_retry(state, "_render", "render")
            attempts += 1
            limit = int(state.get("max_retries_per_stage", {}).get("render", 1))
            if attempts <= limit:
                continue
            decision = _escalate("_render", "render", exc)
            if decision.get("action") == "skip":
                return {"error": f"render failed (skipped by human): {exc}"}
            return {"error": f"render exhausted: {exc}"}


def verify_node(state: VideoPipelineState) -> dict[str, Any]:
    from .render import probe_duration, probe_streams

    out = state.get("output_mp4_path")
    if not out or not Path(out).exists():
        return {"error": "verify: output.mp4 missing"}
    expected = total_duration(state.get("scenes", []))
    actual = probe_duration(Path(out))
    streams = probe_streams(Path(out)).get("streams", [])
    audio = [s for s in streams if s.get("codec_type") == "audio"]
    video = [s for s in streams if s.get("codec_type") == "video"]
    problems: list[str] = []
    if abs(actual - expected) > 2.0:
        problems.append(f"duration {actual:.2f}s vs scenes sum {expected:.2f}s")
    if len(audio) != 1:
        problems.append(f"audio streams={len(audio)}, expected 1")
    if not video or (video[0].get("width"), video[0].get("height")) != (1920, 1080):
        problems.append(f"video stream not 1920x1080: {video}")
    if problems:
        interrupt({"type": "verify_failed", "problems": problems,
                   "instruction": "resume with {action: abort}"})
        return {"error": "verify_failed: " + "; ".join(problems)}
    return {}


def build_graph():
    g = StateGraph(VideoPipelineState)
    g.add_node("validate_brief", validate_brief_node)
    g.add_node("generate_script", generate_script_node)
    g.add_node("human_review", human_review_node)
    g.add_node("validate_script", validate_script_node)
    g.add_node("plan_capture", plan_capture_node)
    g.add_node("capture_ui", capture_node)
    g.add_node("tts_and_captions", tts_node)
    g.add_node("render_video", render_node)
    g.add_node("verify_output", verify_node)
    g.add_edge(START, "validate_brief")
    g.add_edge("validate_brief", "generate_script")
    g.add_edge("generate_script", "human_review")
    g.add_edge("human_review", "validate_script")
    g.add_edge("validate_script", "plan_capture")
    g.add_edge("plan_capture", "capture_ui")
    g.add_edge("capture_ui", "tts_and_captions")
    g.add_edge("tts_and_captions", "render_video")
    g.add_edge("render_video", "verify_output")
    g.add_edge("verify_output", END)
    return g.compile(checkpointer=MemorySaver())
