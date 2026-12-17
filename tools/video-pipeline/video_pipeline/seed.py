"""Deterministic seeded fixture for the Kwanmind first-map video.

Store shape verified in app source (2026-12-14, kwanmind-video-guide worktree):
- LibraryState {entries: LibraryEntry[], activeId, folders} stored as JSON in
  localStorage key "kwanmind.maps.v2" (src/components/studio/storage.ts,
  STORAGE_KEY; readStoredLibrary requires >=1 entry with a valid MapState).
- MapState {nodes: Topic[], links, langs, title, source, nextId}
  (src/lib/types.ts); Topic {id, text: LangMap, def, done, parent, level, x, y,
  collapsed, icon} — same shape as blankState() in src/lib/sample.ts.
- UI language localStorage "kwanmind.uiLang" = "vi" (storage.ts UI_LANG_KEY).
- Welcome seen: "kwanmind.welcome.v1" = {"seen":"dismissed",...} (e2e seed
  pattern) so no welcome sheet leaks into clips.

Fixture: one finished-looking sample map ("Việt Nam ba miền", the app's own
first-run sample shape: root + 3 branch children) plus a second map the user
is actively building (root + 1 child). Capture never shows an empty screen:
the library always holds real maps before any create action is filmed.
"""
import json

CREATED = 1764806400000  # 2026-12-04T00:00:00Z-ish epoch ms, deterministic


def _topic(tid, vi, parent=0, level=1, x=24, y=24):
    return {
        "id": tid,
        "text": {"vi": vi},
        "def": {},
        "done": None,
        "parent": parent,
        "level": level,
        "x": x,
        "y": y,
        "collapsed": False,
        "icon": None,
        "shape": None,
    }


def _map_state(nodes, title_vi=""):
    return {
        "nodes": nodes,
        "links": [],
        "langs": ["vi"],
        "title": {"vi": title_vi} if title_vi else {},
        "source": "",
        "nextId": max(n["id"] for n in nodes) + 1,
    }


def seed_store() -> dict:
    sample_state = _map_state(
        [
            _topic(1, "Việt Nam ba miền", x=24, y=24),
            _topic(2, "Miền Bắc", parent=1, level=2, x=420, y=40),
            _topic(3, "Miền Trung", parent=1, level=2, x=420, y=240),
            _topic(4, "Miền Nam", parent=1, level=2, x=420, y=440),
        ],
        title_vi="Việt Nam ba miền",
    )
    learning_state = _map_state(
        [
            _topic(1, "Kế hoạch học tiếng Anh", x=24, y=24),
            _topic(2, "Mỗi ngày 15 phút", parent=1, level=2, x=420, y=80),
        ],
        title_vi="Kế hoạch học tiếng Anh",
    )
    return {
        "entries": [
            {
                "id": "video-sample-map",
                "name": "Việt Nam ba miền",
                "updatedAt": CREATED,
                "state": sample_state,
                "folderId": None,
            },
            {
                "id": "video-learning-map",
                "name": "Kế hoạch học tiếng Anh",
                "updatedAt": CREATED,
                "state": learning_state,
                "folderId": None,
            },
        ],
        "activeId": "video-learning-map",
        "folders": [],
    }


def seed_settings() -> dict:
    return {"uiLang": "vi"}


def assert_seed_valid(store=None):
    store = store or seed_store()
    entries = store["entries"]
    assert len(entries) >= 2, "need a sample map plus a map being learned"
    assert store["activeId"] in {e["id"] for e in entries}
    for e in entries:
        nodes = e["state"]["nodes"]
        assert nodes and nodes[0]["parent"] == 0, "first node must be the root"
        assert any(n["parent"] != 0 for n in nodes), "seeded map needs a child node"
        assert e["state"]["langs"] == ["vi"]
    assert seed_settings()["uiLang"] == "vi"


def seed_init_script() -> str:
    assert_seed_valid()
    return (
        "localStorage.setItem('kwanmind.maps.v2',"
        + json.dumps(json.dumps(seed_store(), ensure_ascii=False))
        + ");"
        # uiLang is stored as the bare string "vi" (readStoredUiLang compares
        # the raw localStorage value), NOT JSON-quoted.
        "localStorage.setItem('kwanmind.uiLang',"
        + json.dumps(seed_settings()["uiLang"], ensure_ascii=False)
        + ");"
        "localStorage.setItem('kwanmind.recentChanges.seen.v1',"
        + json.dumps(json.dumps({"stamp": "1.4.1"}, ensure_ascii=False))
        + ");"
        "localStorage.setItem('kwanmind.welcome.v1',"
        + json.dumps(json.dumps({"seen": "dismissed", "at": "video-seed"}, ensure_ascii=False))
        + ");"
    )
