# Kwanmind

Vẽ ý nghĩ, nhẹ như mây. Sơ đồ tư duy dễ thương: chức năng gọn như
SimpleMind, giao diện yên tĩnh như một ứng dụng đọc.

A mind-map studio that runs entirely in the browser by default. On first
open it shows the built-in sample map (Next Token Prediction / Dự đoán
token kế tiếp), which is an ordinary, freely editable Bản đồ. From there
you can draw on the canvas or in the Dàn ý, save maps in the Thư viện,
sync them to your own Google Drive, share them read-only, or publish them
as self-contained HTML pages. See `GLOSSARY.md` for the locked vocabulary
and `docs/design.md` for the visual spec and brand.

## Ảnh nổi bật

Bản mẫu *Next Token Prediction* (Dự đoán token kế tiếp) trên canvas:

![Canvas với Bản mẫu Next Token Prediction](docs/screenshots/canvas.png)

Cùng một Bản đồ ở chế độ Dàn ý — sửa trực tiếp trong danh sách:

![Dàn ý của Bản mẫu](docs/screenshots/outline.png)

Ngăn chi tiết của một Chủ đề: Định nghĩa trước, rồi các tùy chọn trong
*Học và tập trung*:

![Ngăn chi tiết đang mở](docs/screenshots/detail-panel.png)

Panel File bản đồ ở tab Đồng bộ mây — lưu vào Thư mục Kwanmind trên
Drive của bạn:

![Panel File bản đồ, tab Đồng bộ mây](docs/screenshots/cloud-panel.png)

Trên điện thoại hẹp, Bản đồ vừa khung trong một chạm:

![Bản đồ trên màn hình điện thoại](docs/screenshots/mobile.png)

## Run locally

```bash
npm ci
npm run dev        # http://localhost:3000
```

## Checks

| Command | What it proves |
|---|---|
| `npm run lint` | ESLint passes |
| `npm run typecheck` | Next typegen + `tsc --noEmit` |
| `npm run test:unit` | Pure logic suites under `src/lib/` and `src/features/` (map model, OPML, Drive, share/publish, style sheets, TTS, templates, guide, …) plus the cloud-guide Worker |
| `npm test` | Playwright end-to-end (builds and starts the app) |
| `npm run build` | Production build |

## The studio

- **Canvas and Dàn ý (outline)** — one Bản đồ, two views. The canvas
  supports auto / top-down / balanced / radial / free layouts, collapse,
  check off Việc, Liên kết chéo, mouse lasso (rubber-band) selection
  (drag over empty canvas; Shift/Ctrl/⌘ adds, Esc cancels — on touch a
  swipe pans and multi-select goes through ⋯ "Chọn nhiều"), pinch zoom
  (two fingers), long-press and right-click context menus, and copy/paste
  of whole Nhánh. The
  outline is editable inline (Enter for a sibling, Tab/Shift+Tab to
  indent, ⋮⋮ grip to reorder) and can filter to Việc chưa xong. On a map
  larger than the view, a gated read-only Bản đồ thu nhỏ (minimap, ADR 0094)
  appears in a stage corner — tap or drag it to pan; it never shows while
  editing or presenting, at ≤480px, or at overview zoom, and it changes
  nothing in the File bản đồ.
- **Thư viện** — every map in one place, grouped in flat Thư mục, with a
  starter-map gallery (Mẫu bản đồ) whose picks mint a fresh Bản đồ.
- **Lịch sử thay đổi** — one Bước thay đổi per edit, kept on this device
  (not in the File bản đồ), viewable and restorable; separate from
  in-session Hoàn tác.
- **Thùng rác** — Delete now moves a map to Trash for 30 days on this
  device; Restore brings it back with its id, folder and cloud link
  intact, and Xóa hẳn removes the entry, its history and its cloud link
  (the real file in Drive is never deleted by the app).
- **Ngăn chi tiết** — the selected Chủ đề's Định nghĩa first, then Mức,
  Hạn, Biểu tượng, Hình dạng, Nhãn màu, Ảnh trong node, File đính kèm and
  Liên kết ngoài; a docked panel on wide screens, a bottom sheet under
  900px.
- **Hạn on every Chủ đề** — any topic (including the root) can carry a due
  date (ADR 0096): on a Việc it keeps its task meaning (overdue/today/done);
  on a plain Chủ đề it is a neutral milestone date — no "Quá hạn" wording, no
  reminder banner, and it survives turning a Việc back into a plain topic.
- **Optional packages, off by default** — Hẹn giờ tập trung (focus timer),
  Giọng đọc Chủ đề (browser-voice read-aloud), and Nhắc hạn Việc
  (due-date reminders, Việc only), enabled per Chủ đề/Việc from Ngăn chi tiết under
  Học và tập trung.
- **Trợ lý vẽ bản đồ (Map guide assistant)** — the in-app help panel
  (`GuidePanel`): bundled guide passages answer locally; an optional
  answer rewritten by your own Cloudflare Worker (`Trả lời AI`, ADR 0017)
  needs that Worker's URL plus a per-device Mã trợ lý. It explains how to
  use the app; it does not draw maps for you (that is External AI below).

## Files, cloud and sharing

All four flows live in the Panel File bản đồ (`JsonPanel`), in this order:
File & paste JSON → Cloud sync → Exchange format (OPML) → Share & Publish.

- **File bản đồ (JSON)** — import/export the lesson-mindmap shape below;
  unknown or invalid optional fields are dropped and reported on import.
- **Cloud sync (Google Drive)** — optional sign-in to your own Google
  account; each linked Bản đồ keeps one file in a visible `Kwanmind/`
  folder in your Drive. Saving stays manual; the app never deletes the
  real Drive file. Opening the cloud panel (or saving) checks the Drive
  file against this device's trace: if another device saved since, the
  panel says "Có bản mới hơn trên mây" / "A newer version is on the cloud"
  before you overwrite it (ADR 0090 Decision 5; no merge, no auto-pull).
- **OPML** — export/import outlines (lossy: node images and attachments
  travel as refs only, never as file contents).
- **Read-only link** — `#map=` + base64url(deflate(JSON)) in the URL
  fragment (ADR 0037): text, positions and Liên kết chéo only; opening it is
  view-only and "Lưu bản vào Thư viện" makes your own copy. The sender may
  bake an in-payload expiry (`exp`, never / 1 / 7 / 30 days, ADR 0093;
  old links without `exp` never expire) which the receiving app honours —
  an expired link opens to an "link hết hạn" state instead of the map.
  Expiry is app-honoured, not server-enforced: there is still no
  revocation, and anyone holding the link keeps its contents. Links you
  create are listed locally on this device (re-copy, see expiry, remove
  the local entry — removing it does not invalidate copies already sent).
- **HTML export, two kinds** — a minimal, script-free share page for when
  a link is too long (ADR 0043), and a fuller published page with
  definitions, in-session checkboxes, browser read-aloud and embedded
  images that opens offline and can go on any static host (ADR 0044).
  Neither is hosted by a server and neither pushes anywhere by itself.
- **PNG/PDF export** — the canvas as an image or a PDF.

## External AI

You can have an outside AI (any chat/agent you choose, outside Kwanmind)
draw a map from a PDF, URL or notes: copy a prompt from
`public/prompts/prompt-vi.txt` / `prompt-en.txt`, or point that AI at the
bundled skill in `public/prompts/kwanmind-map/SKILL.md`. It replies with
exactly one `MindmapFile` JSON block; paste or pick the file here to
preview it, then save it into the Thư viện. Kwanmind sends nothing to
that platform and keeps nothing from it — the paste is yours to make.

## Look

- **Themes / canvas styles** — built-in stage styles plus a gallery of
  12 palettes (Bộ sưu tập phong cách, ADR 0039), picked from the Display
  popover; your choice is device-local and never enters the File bản đồ.
- **Style sheets (Bảng phong cách, ADR 0069)** — four branch-coloured
  palettes (Đậm theo nhánh, Viền đêm, Chỉ đường màu, Thép đá) that colour
  level-1 branches in sequence and shade down by level, with a mini-tree
  preview and "Sửa" to derive your own; also device-local
  (`sheet:<id>`), independent of Nhãn màu.
- **Contrast gate** — text on any chosen colour/background must read at
  ≥ 7:1 (connectors ≥ 3:1); custom styles and sheets below the gate
  cannot be saved (ADR 0042, extended ADR 0069).
- **VI / EN** — the whole UI (`src/components/studio/strings.ts`) and map
  text are bilingual (`vi` / `en`); a topic carries one text and one
  Định nghĩa per language, and missing translations are filled from the
  Ngôn ngữ chính on export.

## Map file format

Import and export use the lesson-mindmap JSON shape (ADR 0003):

```json
{
  "langs": ["en", "vi"],
  "root": {
    "t": { "en": "Tokenizer", "vi": "Bộ tách token" },
    "d": { "en": "Splits raw text into tokens.", "vi": "Chia văn bản thành token." },
    "l": 2
  }
}
```

`t` is topic text per language, `d` the definition, `l` the level (1–3),
`c` the child topics. A Bản đồ holds one or more Chủ đề gốc
(`parent === 0`, ADR 0068); optional fields (icon, shape `s`, colour
`col`, image ref `im`, attachments `at`, link `u`, due date `due`,
recurrence `rpt` per ADR 0095) are sanitised on import.

## How it ships

Branch → PR → CI green → merge to `main` → Vercel production; PRs get a
preview. Full rules in `docs/devops.md`; decisions in `docs/adr/`.

## Current limits

- Local by default: maps, history, trash and style choices live in this
  browser (`localStorage` + on-device media store) until you link a map
  to Google Drive or export a file. Node images and attachments never
  sync to the cloud — they travel as references only (ADR 0038, ADR 0042).
- Read-only links have no server-side revocation and HTML exports have no
  expiry or server copy, so anyone with the link/file can read the map
  (before any sender-chosen, app-honoured link expiry, ADR 0093).
- Live collaboration (several people editing one map at once) is not
  built — the share page is a static file, not a shared session.
  See `docs/design.md` for the full list.
