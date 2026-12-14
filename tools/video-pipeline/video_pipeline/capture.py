"""Real-UI capture with Playwright for the Kwanmind first-map guide.

Viewport 390x844 (phone). Each scene records its own clip; navigation inside
a clip is real app UI (no fake overlays). Selectors verified against the app
source on 2026-12-14:
- "Thư viện" button opens the library panel (e2e/library-state.spec.ts)
- "＋ Bản đồ mới" creates a blank map and closes the panel
  (src/components/studio/LibraryPanel.tsx, t.newMap)
- Node editor: double-click [data-node-id="1"], buttons
  "Thêm Chủ đề con" / "Thêm Chủ đề cùng cấp" (e2e/edit-child-sibling-buttons)
- Topbar rename: [data-testid="topbar-mapname"] -> "topbar-rename-input",
  Enter saves (e2e/topbar-rename.spec.ts)
- Save state chip: [data-testid="header-save-state"]
Seed (seed.py) puts two real maps in the library before any clip, so no
capture ever shows an empty screen.
"""
from __future__ import annotations

from pathlib import Path


class CaptureError(RuntimeError):
    pass


CAPTURE_W, CAPTURE_H = 390, 844
APP_REGION_W = 499  # pillarbox: 390/844*1080, contain never cover


def _map_rect(rect):
    s = 1080 / CAPTURE_H
    return {
        "x": round(rect["x"] * s),
        "y": round(rect["y"] * s),
        "width": round(rect["width"] * s),
        "height": round(rect["height"] * s),
    }


def _rect(page, locator):
    return _map_rect(
        locator.first.evaluate(
            "e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}}"
        )
    )


def _goto_home(page, base_url: str) -> None:
    page.goto(base_url + "/", wait_until="networkidle")
    page.wait_for_selector('[data-node-id="1"]', timeout=20_000)
    page.wait_for_timeout(600)


def _open_library(page):
    # Accessible name is "Mở Thư viện" (aria-label). Header buttons sit in a
    # continuously animating bar at 390px, so Playwright's scroll-into-view
    # stalls; an in-page click drives the same React handler reliably.
    btn = page.locator("header button", has_text="Thư viện").first
    btn.wait_for(state="visible", timeout=15_000)
    hl = _rect(page, btn)
    btn.evaluate("e => e.click()")
    page.wait_for_timeout(900)
    return hl


def _click_new_map(page):
    btn = page.get_by_role("button", name="＋ Bản đồ mới", exact=True).first
    btn.wait_for(state="visible", timeout=15_000)
    hl = _rect(page, btn)
    btn.evaluate("e => e.click()")
    page.wait_for_timeout(1000)
    return hl


def _open_node_editor(page):
    node = page.locator('[data-node-id="1"]')
    node.wait_for(state="visible", timeout=15_000)
    # Canvas is continuously laid out; a synthetic dblclick opens the same
    # editor the real double-click does (verified against app source/e2e).
    node.evaluate("e => e.dispatchEvent(new MouseEvent('dblclick', {bubbles: true}))")
    page.wait_for_timeout(700)


def capture_scene(
    ui_action: str,
    out_dir: Path,
    base_url: str,
    viewport: tuple[int, int] = (390, 844),
) -> tuple[Path, dict | None]:
    from playwright.sync_api import sync_playwright

    out_dir.mkdir(parents=True, exist_ok=True)
    launch_kwargs: dict = {
        "args": ["--autoplay-policy=no-user-gesture-required", "--mute-audio",
                 "--disable-gpu", "--no-sandbox"]
    }
    import glob as _glob
    import os

    override = os.environ.get("VIDEO_PIPELINE_CHROMIUM")
    candidates = [override] if override else sorted(
        _glob.glob(str(Path.home() / ".cache/ms-playwright/chromium-*/chrome-linux64/chrome"))
    )
    candidates = [c for c in candidates if c and Path(c).exists()]
    if candidates:
        launch_kwargs["executable_path"] = candidates[-1]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(**launch_kwargs)
        context = browser.new_context(
            viewport={"width": viewport[0], "height": viewport[1]},
            record_video_dir=str(out_dir),
            record_video_size={"width": viewport[0], "height": viewport[1]},
            device_scale_factor=2,
        )
        page = context.new_page()
        from .seed import seed_init_script

        page.add_init_script(seed_init_script())
        highlight = None
        try:
            if ui_action == "show_sample_map":
                # Seeded library has the learning map active; open the panel
                # and switch to the sample map so a real, populated map shows.
                _goto_home(page, base_url)
                _open_library(page)
                page.wait_for_timeout(600)
                page.get_by_text("Việt Nam ba miền", exact=True).first.evaluate("e => (e.closest('button')||e).click()")
                page.wait_for_timeout(1200)
                highlight = _rect(page, page.locator('[data-node-id="1"]'))
            elif ui_action == "open_library_create":
                _goto_home(page, base_url)
                hl = _open_library(page)
                highlight = _rect(page, page.get_by_role("button", name="＋ Bản đồ mới", exact=True).first) or hl
                _click_new_map(page)
            elif ui_action == "add_root_child":
                _goto_home(page, base_url)
                # Library -> create a fresh blank map, then grow it.
                _open_library(page)
                _click_new_map(page)
                page.wait_for_selector('[data-node-id="1"]', timeout=15_000)
                page.wait_for_timeout(700)
                _open_node_editor(page)
                editor = page.locator(".km-node .edit")
                editor.fill("Ý chính của tôi")
                page.keyboard.press("Enter")
                page.wait_for_timeout(400)
                _open_node_editor(page)
                add_child = page.get_by_role("button", name="Thêm Chủ đề con", exact=True)
                add_child.wait_for(state="visible", timeout=15_000)
                highlight = _rect(page, add_child)
                add_child.evaluate("e => e.click()")
                page.wait_for_timeout(500)
                editor2 = page.locator(".km-node .edit")
                editor2.fill("Nhánh con đầu tiên")
                page.keyboard.press("Enter")
                page.wait_for_timeout(1200)
            elif ui_action == "rename_map":
                _goto_home(page, base_url)
                name_btn = page.get_by_test_id("topbar-mapname")
                name_btn.wait_for(state="visible", timeout=15_000)
                highlight = _rect(page, name_btn)
                name_btn.evaluate("e => e.click()")
                page.wait_for_timeout(600)
                rename_input = page.get_by_test_id("topbar-rename-input")
                rename_input.wait_for(state="visible", timeout=15_000)
                rename_input.fill("Bản đồ đầu tiên của tôi")
                page.wait_for_timeout(500)
                rename_input.press("Enter")
                page.wait_for_timeout(1200)
            elif ui_action == "show_saved_map":
                _goto_home(page, base_url)
                chip = page.locator("[data-testid='header-save-state']")
                try:
                    highlight = _rect(page, chip)
                except Exception:
                    highlight = _rect(page, page.locator('[data-node-id="1"]'))
                page.wait_for_timeout(1600)
            else:
                raise CaptureError(f"unknown ui_action: {ui_action}")
            video = page.video
            context.close()
            clip_path = video.path() if video else None
            browser.close()
        except Exception:
            try:
                context.close()
                browser.close()
            except Exception:
                pass
            raise
    if not clip_path:
        raise CaptureError("no video recorded")
    return Path(clip_path), highlight
