# Kwanmind product spec

Settled in the grill-with-docs session of 2026-12-07, from the research in
`docs/research/simplemind-vs-ithoughts-features.md` and
`docs/research/user-feedback-and-needs.md`. Decisions Q1–Q12 below are
numbered as asked during the session.

## Who it is for (Q1)

Người Việt mới vẽ bản đồ lần đầu: học sinh, sinh viên, người đi làm.
The bilingual File bản đồ format (ADR 0003) stays as content, not as the
audience lock-in. Still the reference apps: SimpleMind is the living
competitor; iThoughts ceased trading in January 2024.

## Money (Q2, Q12)

- Core features are free, permanently — including checkboxes and
  cross-links, which SimpleMind keeps behind Pro.
- Nothing is sold until sync ships. The price is set then.
- When money arrives it is one price, one time, every device. No
  subscription, no per-platform re-payment — the most repeated complaint
  against both reference apps.

## Sync (Q3, Q10 → ADR 0006)

Open and save the File bản đồ inside a folder in the person's own cloud
storage (their Dropbox/Google Drive/iCloud), not on a Kwanmind server.
No account. A Worker-based sync is deferred and only revisited if the
folder path fails on mobile browsers. (Done in feature H per PO-H1..H8 +
ADR 0012: each Thư viện entry links to at most one cloud file via File
System Access + IndexedDB handles; editing never writes the cloud file by
itself — only the explicit Save to cloud action does, with permission
re-check and an overwrite confirmation on external changes (last-save-wins,
no merge). Browsers without File System Access keep manual download/upload
with a guidance line. First release is free: no paywall, no payment code;
the one-time price is decided in a separate session after sync has run.) Editing lock (PO-LK, ADR 0025): a per-Bản đồ, per-device interaction gate — content commits are refused while locked (view-only collapse changes still pass), reading stays fully open, and the lock never enters the File bản đồ. Optional features ship as lazy packages behind host ports (ADR 0027): the pilot Focus timer (PO-PM) is off by default, loads only when enabled in the ⋯ menu, runs work/break sessions attached to the selected Chủ đề through those ports, never writes the map or its cloud file by itself, and keeps its settings and session counts under its own namespaced storage on this device. Presentation mode (PO-SL, ADR 0028) is complete: a session-only, read-only preorder walk over a frozen entry snapshot, framed step by step with the two-axis fitView, with presenter notes from Định nghĩa and exact view restore on exit. Branch focus (PO-BF, ADR 0040): a single-level, session-only view state — `focusedBranchId` in the host, never stored in the File bản đồ — that keeps the focused branch (root + descendants) clear, dims ancestors one step less (`--branch-dim-ancestor`), and dims all other branches (`--branch-dim`); activated by the floatbar/menu button, `F` or Cmd/Ctrl+. outside edit mode, or Alt+double-click (plain double-click keeps editing), exited by Esc (before focus mode) or the same toggle; while active, dimmed topics leave the tab order with `aria-hidden` and clicking one moves branch focus to its branch; inert during presentation, usable while locked, opacity transition only. Starter-map templates (PO-Templates, ADR 0046): the Thư viện drawer offers "Từ mẫu" beside "Bản đồ mới" — an embedded index (id, VI/EN name, nodeCount) lists 8 Mẫu Bản đồ instantly offline, each body loads by dynamic import only when picked (Pomodoro-registry pattern, ADR 0027/0040), and applying one mints a fresh ordinary Bản đồ through the existing Library create path (new node ids, no template flag, never overwrites the active map). Catalogue v1: ≤8 mẫu, ≤40 nodes each, ≤3 levels; bodies are versioned JSON node trees, not downloadable files. The cloud header icon toggles the File bản đồ panel outside the dirty/saving/relogin acts, and the Library drawer opens from a burger button at the left of the Top Bar (PO-BG, ADR 0031). Thư viện is a one-level folder tree in a left drawer (PO-LIB, ADR 0020): flat folders sorted by folded name, maps keep insertion order, folder state is device-local metadata never written into the File bản đồ, deleting a folder returns its maps to the root. The drawer also filters the tree in place by folded map name (PO-LS): accent-folded substring match on the entry name only, with folder expansion shown temporarily and never persisted. The optional guide AI runs on the person's own Worker (ADR 0017): checksum-verified code shipped in the repo, setup card generates the assistant key on-device, /ai/guide answers only from bundled passages and fails silently back to them; no Google Picker/OAuth, Drive stays the user's folder via existing pickers.

Task due dates (ADR 0045, entry per ADR 0052; explainer per ADR 0054): a Việc shows one explainer line under the Hạn label — “Ngày hạn giúp app nhắc việc này khi đến ngày — khi mở app. Đã xong thì không nhắc nữa.” — above the quick-picks; plain topics/Root get no such line here (non-task note lives on its own branch). a Việc (checkbox Chủ đề) may carry a Hạn — File field `due`, a local `YYYY-MM-DD` day set in the Ngăn chi tiết via ≥48px quick-pick buttons (Hôm nay / Ngày mai / +7 ngày / Cuối tuần = nearest Saturday, Sunday → +6) above a ≥48px full-width text button «Chọn ngày khác…» that folds open the kept native date input (hidden by default, auto-open with a «Ngày khác: … (đổi)» button label when the hạn matches no quick pick, auto-fold when a quick pick is tapped; one behaviour desktop/mobile, Tab: quick picks → «Chọn ngày khác…» → date input → Xoá hạn, no focus trap, no duplicate second «Hạn» label — input keeps `aria-label`), applying on tap with text+`aria-pressed` selected state; invalid input shows a text error and keeps the old hạn; invalid values drop on import. Overdue = unticked and due before local today (due today is the separate "Hôm nay"); the Dàn ý badge always carries icon+text, never colour alone, and the only-unfinished filter respects hạn ordering. The in-app reminder (banner once/day, no push) is lazy package `due-reminders`, off by default; the date field and its text are core and survive with the package off.

## Feature order (Q6–Q9, proposed sequence in Q13)

1. **Thư viện** — many maps: create, rename, delete, switch. Today there
   is exactly one map; this is the most basic missing piece.
2. **Studio state deepening + one theme module** — the architecture
   groundwork (report candidate 1 and 2) so features below land in a
   testable place.
3. **Drag to reorder siblings** in Bố cục tự động.
4. **Export PNG**, then PDF (done: editable vector PDF, one page at map
   bounds, embedded subset Be Vietnam Pro with full Vietnamese coverage —
   PO-G1..G5, no raster, no print dialog). JSON stays the File bản đồ.
5. **Biểu tượng** (done) — 8 preset marks (star, flag, lightbulb, question,
   book, target, heart, people) attachable to a topic, chosen from the detail
   panel or the floating toolbar overflow; stored as optional file content
   per ADR 0010 and drawn identically in Bản đồ, Dàn ý, PNG and PDF.
   **Liên kết ngoài** (done, PO-EN, ADR 0032) — one http/https URL per
   Chủ đề (field `u`, root included), edited in the Ngăn chi tiết, opened
   from its own chip on the node or Dàn ý, drawn as a small link mark in
   PNG/PDF without the URL text; invalid schemes are dropped and reported
   on import. **Phong cách tự tạo** (done, PO-ST, ADR 0033) — up to 20
   user palettes (six hex colors, device-local only, never in the File bản
   đồ) created from the Display popover with live preview and a contrast
   guard (save blocked below 4.5:1), applied as inline canvas variables and
   PNG/PDF export. **Bộ sưu tập phong cách** (done, PO gallery, ADR 0039) —
   12 shipped palette presets (six hex each, VI/EN names) in the Display
   popover as a swatch grid, selected as `gallery:<id>` in the same
   device-local state: never in the File bản đồ, never a custom slot,
   shipped as build data in core (not an ADR 0027 lazy package), preview and
   PNG/PDF export through ADR 0033's shared mapping, every palette gated at
   contrast ≥ 4.5:1 by test; editing one creates a custom style. **Hình dạng** (done, PO-SH, ADR 0034) — one outline per
   Chủ đề (Bo góc default / Chữ nhật / Viên nang, field `s`, root included),
   picked in the Ngăn chi tiết or the floating toolbar ⋯, drawn identically
   in PNG/PDF via one pure radius function; OPML and Dàn ý do not carry it;
   unknown values are dropped and reported on import.6. **Pinch zoom** (done, PO-C1..C7): two-finger touch pinch (Pointer Events)
   and Chrome/Edge trackpad pinch (Ctrl/Cmd + wheel) on the canvas, anchored
   at the pinch centre / cursor within the existing 0.3–2.0 clamp; stage
   `touch-action: none` with one-finger empty-canvas pan by scrolling the
   stage. A second finger cancels an in-flight drag (data and undo
   untouched); the remaining finger only pans and its lift fires no
   click/double-click. Ignored while editing text, and zoom stays put while
   Help/palette/popovers are open (cross-link arming survives pinch). Wheel
   without Ctrl/Cmd keeps default scrolling; page zoom is blocked only on
   the stage (non-passive wheel + gesturestart shield). View-only: no undo,
   no persistence, dock zoom/Fit/Root unchanged.
7. **Lasso multi-select** (rubber-band selection).
8. **Sync** per ADR 0006 (done, feature H); price decided in a separate session after sync runs.

## Not now

- Import/export in other formats. OPML is done (PO-OP, ADR 0029): a
  two-way interchange adapter outside the File bản đồ format. Still
  parked: Markdown/text outlines, `.mm`, and `.itmz` — which is an
  **iThoughts** file (SimpleMind imports it), not a SimpleMind file, an
  earlier research line had that backwards.
- iThoughts-style task fields (start/due dates, priority, effort/cost).
  A checkbox and Tiến độ are enough for this audience.
- Real-time collaboration. Neither reference app has it; shared files
  are one-editor-at-a-time.
- Photo attachments on topics (Biểu tượng comes first).
- Selling anything before sync.

## Architecture decisions carried in

- Pure map rules stay in `src/lib/mindmap.ts` behind the same interface
  (ADR 0004); the studio-state deepening adds composite operations
  (selection fallback after delete, split-topic, drop-to-reparent,
  undo/redo) behind its own small interface, unit-tested at that seam.
- One theme module owns the storage key, the pre-paint init script, and
  theme applying; layout and studio both call it.

## Layout v2 (grill 2026-12-07, mockup `docs/mockup/layout-refactor.html`)

Canvas-first hierarchy; behavior and labels otherwise frozen.

- Top: one slim header row (brand, Bản đồ/Dàn ý, Thư viện, JSON, theme,
  VI/EN), then one thin tools row (layout mode, canvas style, tagline,
  Ngăn chi tiết toggle). The big hero title goes away.
- Thư viện opens as a small popover under its button — canvas does not
  move down.
- Node actions stay above the canvas, grouped with separators, really
  disabled when not applicable, horizontally scrollable when narrow,
  minimum ~40px hit height.
- Ngăn chi tiết defaults to closed on every width, so the map opens
  full-width like a chartboard — brainstorm first, chrome on demand.
  The toggle opens it at 300px on wide screens or as a right drawer
  below 900px (preference remembered).
- Bottom dock stays floating and centered, compact at narrow widths.

Outline inline editing (ADR 0048, core — not an ADR 0027 lazy package): the Dàn ý edits in place through the same `commit()` path as the canvas (`setText`/`addSibling`/`addTopic`/`moveTopic`/`reorderTopic`, Lock gate at `commit()`). Single click/tap selects and syncs the canvas selection without leaving the panel; double-click, second tap (<400ms), or F2/Enter on the selected row opens the inline editor (⤢ jumps to the Map). While editing: Enter commits and adds a sibling row and edits it, Tab indents under the previous sibling, Shift+Tab outdents (no-op for root's children — deliberately unlike canvas Shift+Tab split; `Shortcuts.tsx` documents both surfaces), Esc cancels, Ctrl/⌘+Enter commits and exits, blur commits. IME composing (`isImeComposing` or composition session) never triggers Enter/Tab actions. The ⋮⋮ grip drags to reorder/re-parent (HTML5 on desktop, pointer events on touch; root never drags); row buttons ＋/⊕/▶/◀/⤢ cover touch and non-keyboard use (editor and buttons ≥40px). Search-flat and only-unfinished modes are jump-only with a "Đang lọc" banner; colour-filter dimming stays editable. No Delete in outline this round. All edits go through `commit()`, so undo/redo and history behave exactly as on canvas.

## Layout v3 (grill 2026-12-07, đợt 1)

One-row Top Bar + Hiển thị popover + Chế độ tập trung; labels and shortcuts
otherwise frozen from Layout v2. Decisions Q1–Q4, Q11 of the grill.

- Top: one row always (no second-row wrap on narrow screens — labels shorten,
  the map name ellipsises). Left: brand, current Bản đồ name (the Thư viện
  entry name; renaming stays in Thư viện only, no inline edit this round),
  Bản đồ/Dàn ý switch. Right, in order: Thư viện, Ngăn chi tiết toggle,
  File bản đồ (`{ } JSON`), PNG export (immediately after JSON, kept on the
  Top Bar), Chế độ tập trung entry, and the Hiển thị popover trigger. The old
  second tools row and tagline are gone; Ngăn chi tiết toggle sits on the Top
  Bar now.
- Hiển thị popover (closes on Esc or outside click; trigger carries
  aria-pressed/aria-expanded): gam Sáng/Tối/Tương phản/Tự động, canvas styles
  Mono/Sky/Warm/Night, VI/EN, and the layout group (button labels stay
  "Auto layout"/"Free-form" per glossary).
- Chế độ tập trung: hides the Top Bar, action bar, hints and shortcuts table;
  the canvas remains with a small floating toolbar in the bottom corner
  (undo/redo/zoom/fit/root — no Mức chi tiết). Exit via Esc or the floating
  "Thoát chế độ tập trung" button; never auto-hides. Esc closes an open
  popover first. Entering it closes the Thư viện/Hiển thị popovers and the
  File bản đồ panel. State is session-only (not persisted across reloads).

## Backlog đợt 2–3 (grill decisions, not yet built)

- Đợt 2.2 (done, PO-T2 — floating toolbar + Q9): the fixed pill row is gone in
  Bản đồ view. An icon-only floating toolbar sits beside the selected Chủ đề
  (primary "+ Chủ đề con"; at Chủ đề gốc that is the only button, no ⋯; at a
  regular Chủ đề: + Cùng cấp, Checkbox, Thu gọn/Mở only with children, and a
  ⋯ holding Chọn nhiều/Cross-link/Mở Ngăn chi tiết/Xóa). It hides while
  editing, dragging, in Chế độ tập trung, and in Dàn ý (which keeps its own
  "Chỉ việc chưa xong" row), and flips side near the canvas edge. Q9 landed
  with it: Gọn hides the second-language line except on the selected Chủ đề,
  Chi tiết and up show it, ellipsis always carries a full-text tooltip, no
  hover-wrap (glossary updated in the same change). ADR 0009 (bottom sheet)
  and ADR 0010 (Biểu tượng as file content) are saved in docs/adr/ ahead of
  their batches. Đợt 2.4 — Q7/Q8 (done, PO-F1..F6, ADR 0009): desktop Ngăn
  chi tiết resizes by dragging its left edge (default 300px, min 260px, max
  480px and ≤45vw, remembered per machine in localStorage
  `kwanmind.railWidth` shared across Bản đồ; handle: ←/→ 8px, Home/End to
  min/max) with an in-panel × close button (≥40px). Under 900px it is a
  two-stop bottom sheet instead of the drawer (thu gọn 30dvh, mở rộng 85dvh
  under a visible scrim strip; grip-only drag: below 15dvh closes, mid snaps
  to thu gọn, above 57dvh snaps to mở rộng; scrim/× closes from any stop;
  focusing Định nghĩa lifts the sheet to mở rộng anchored to visualViewport
  with the field and close button above the keyboard). Closed by default on
  every width when nothing is remembered; reopening after a close always
  lands at mở rộng on narrow screens; crossing 900px while open docks at the
  remembered width (≥900px) or opens expanded (<900px). Glossary Ngăn chi
  tiết updated in the same change. Đợt 2.3 — Q10 (done, PO-E1..E7): Dàn ý search box (always visible in the
  Dàn ý toolbar, left of "Chỉ việc chưa xong"; placeholder "Tìm Chủ đề...",
  no global open shortcut). Matches current-language topic text only (never
  Định nghĩa, never other languages, never across Bản đồ), folding đ→d via
  NFD accent-strip, case-insensitive, trimmed, run on committed input (IME
  composing keeps the last committed results; compositionend filters at
  once). Results intersect the Mức chi tiết cap and, when on, Việc chưa xong
  itself; collapsed Nhánh are searched without auto-expanding. Non-empty
  query renders a flat preorder list with <mark> on the matched span of the
  original text, the ancestor path from Chủ đề gốc, and per-topic checkboxes;
  empty query returns the nested outline. Clicking/Enter jumps to the first
  (or clicked) result: Bản đồ view, collapsed ancestors opened (not the
  result itself), topic selected and centred, zoom unchanged, no Ngăn, no new
  undo step. Esc in the box clears the query first (focus stays), then blurs;
  the query dies when leaving Dàn ý and is never persisted. No new ADR (PO-E8). Q12 is the Q5 root rule above.
- Đợt 2.1 (done, spirit grill PO-S1..S5): icon-only Top Bar (brand mark only,
  map name and Bản đồ/Dàn ý text kept; Thư viện/Ngăn chi tiết/Chế độ tập trung
  icon-only with tooltips ≥40px), one-column ⋯ menu holding Xuất PNG, File bản
  đồ, Hiển thị and Trợ giúp; zoom −/＋ hidden in the dock ⋯ ("Thu phóng") with
  Vừa khung/⌖ Gốc icon-only always visible (mini-dock in Chế độ tập trung keeps
  Layout v3). Permanent hint lines and the on-screen shortcuts table are gone:
  Help (⋯ → Trợ giúp, or ? when not editing) holds the shortcuts/gestures table
  (implemented operations only, no Nguồn column), and at most one smart hint at
  a time (6s, × dismisses forever, doing the hinted action marks learned, max 3
  shows per trigger then remembered in localStorage; Help → "Hiện lại gợi ý"
  clears only the hint flags). The fixed action pill row stays in 2.1 and is
  replaced by the floating toolbar in 2.2.
- Đợt 3 — Q15 (done, PO-I1..I5): command palette (⌘K/Ctrl+K, also ⋯ → Tìm
  lệnh) around the open Bản đồ only: selected-topic commands per the
  floating-toolbar rules (root: child only) plus Bản đồ/Dàn ý, Thư viện,
  Mức chi tiết ×3, zoom/fit/root, Chế độ tập trung, Xuất PNG, File bản đồ —
  only commands that already exist, labels from strings.ts matched in both
  languages (folded đ→d, case-insensitive substring, fixed order, no recents
  or persistence). In Dàn ý the topic and zoom groups drop out; in Chế độ tập
  trung only the five mini-dock commands remain. Esc closes one layer at a
  time (palette first). No cross-map topic search, no create-map command.

## UX-1 (done, PO-U1)

- `kwanmind-cicd-probe` meta removed. `apple-mobile-web-app-status-bar-style`
  follows the applied theme like theme-color (dark/contrast →
  `black-translucent`, light → `default`) in both the pre-paint init script
  and `applyTheme`.
- Glyph-only buttons carry UI-language aria-labels everywhere (Top Bar, dock,
  floating toolbar, detail panel): ⋯ reads "Xem thêm"/"More options" to
  screen readers (glyph unchanged in normal mode), dock group labels are
  localized (“Điều khiển Bản đồ”, “Mức chi tiết”, “Thu phóng”), and every
  glyph is aria-hidden. The visible L1/L2/L3 chips in the detail panel jump
  list are gone; rows keep indentation and carry "Mức N" in aria-label.
- Contrast audit: every readable text pair measures ≥7:1 computed in every
  theme × canvas style (disabled/separators exempt). Fixed via CSS variables
  only: light --mu #4f504b (7.5:1 on --sf), --err #9c1a10, --ok #12592c;
  dark/contrast --err #ff7a6e, --ok #3dd68c, dark --mu #b5b5af; node secondary
  line no longer uses opacity (full node-ink color). Touch audit: every
  visible button ≥40×40px at desktop and 390px in normal mode (node-internal
  collapse toggle excluded — it scales with canvas zoom).
- First visit with no saved UI language follows navigator.language (vi* → VI,
  else EN); a saved `kwanmind.uiLang` wins; `<html lang>` always follows the
  current UI language. No ADR for UX-1 (ADR 0011 belongs to UX-2).

## UX-2 — Chế độ dễ đọc (done, PO-U2/U3/U4, ADR 0011)

Opt-in persisted display mode (localStorage `kwanmind.easyRead`, off by
default), toggled from the Hiển thị popover together with A−/A+ text-size
steps (`kwanmind.textScale`: 100/112/125%, never below the 100% floor while
on). Applied pre-paint via the theme init script (html.easy-read class +
--text-scale) so there is no flash. When on: targets ≥48px, text labels under
Top Bar and dock icons, dock zoom −/+ always visible with Hoàn tác/Làm lại
word labels, body text ≥17px and topic text ≥18px (rem-scaled by the step),
one language at a time on topics at every Mức chi tiết, wider outline
indent, and a debounced (≥800ms) transient "Đã lưu trên máy này" status chip
after each save to this device's browser storage. Also landed from PO-U3:
detail-level segment tooltips (Ý chính/Tất cả), a first-change smart hint
explaining Mức chi tiết, and an explanatory aria-label on the panel Mức
select. Turning Easy off restores ADR 0008 chrome exactly. ADR 0062 adds a
one-tap header shortcut “Dễ đọc” (always visible, word pill “Bật ✓/Tắt” ≥48px,
same handler/key as the Hiển thị row which gains the same pill), raises the
screen leaf floor to 14px and screen branch/root to 16px, and deliberately
keeps PNG/PDF export at leaf 12px / branch 14px.

## PO-M — Narrow portrait consolidation (done, ADR 0013)

At ≤480px (normal mode): Thư viện and Chế độ tập trung move from the Top Bar
into the header ⋯ menu (word items), and zoom steps move into the dock
⋯ (Bottom More: Phóng to, Thu nhỏ; aria "Thu phóng") while Hoàn tác/Làm lại
stay always visible in row 1 of the two-row narrow dock (ADR 0055), and
the floating toolbar collapses to "+ Chủ đề con" + its ⋯ (Cùng cấp/Checkbox/
Thu gọn-Mở join that menu). Above 480px, in Chế độ dễ đọc, and in Chế độ tập
trung (mini-dock) the ADR 0008/0011 layout is unchanged; the Easy ≤480 dock
may wrap to two rows. Header ⋯ order: Xuất PNG, Xuất PDF, Tìm lệnh (⌘K),
Thư viện (≤480 only), Mở rộng tất cả, Thu gọn tất cả, Chế độ tập trung
(≤480 only), File bản đồ, Hiển thị, Trợ giúp. Expand-all/Collapse-all are
single undo steps in the header ⋯ and palette at every width (collapse also
selects the Chủ đề gốc; disabled states follow the current detail level /
root collapsed state). Palette also gains Hoàn tác/Làm lại (with shortcut
chips) in every view including focus mode. First load at ≤480px opens at
Mức chi tiết Chi tiết, zoom 1.0 scrolled to the Chủ đề gốc (desktop keeps
Đầy đủ + fit); never re-applied on rotate/map switch. Esc-closing a ⋯ menu
returns focus to its button; view/detail-level segments and floatbar toggle
menuitems carry aria-pressed.

## PO-K lát đầu — Trợ lý vẽ bản đồ (done, ADR 0014)

Offline first slice: a guide panel (Top Bar icon, ⋯ menu, ⌘K palette) with a
pure async first-map state machine (idle→goal→center→branches→review→done,
CONFIRM applies once through the existing commit path; BACK/CANCEL/help text
commands; busy-locked events; versioned localStorage restore with reset
notice; AbortSignal timeouts) and local bundled how-to retrieval (top-3,
same-language answers with sources, no invented answers). The AI service is
a stub returning null behind its interface — no Cloudflare/Worker call, no
Bản đồ content leaves the device. Worker/AI and the parked
per-topic Q&A / speaking practice roles remain for later decisions.
(PO-KR correction, ADR 0015: the flow engine is now LangGraph.js
lazy-loaded on the first flow event, with the unicorn as assistant logo.)

## PO-TY — Trải nghiệm gõ chữ trên Bản đồ (hoàn thành, ADR 0021)

Bảng phím theo ADR 0021: khi không gõ, `Enter` thêm Chủ đề cùng cấp và sửa
node mới, `Tab` thêm Chủ đề con và sửa node mới, `F2` mở sửa Chủ đề đang
chọn với caret ở cuối; khi đang gõ, `Enter` lưu rồi thêm cùng cấp, `Tab` lưu
rồi thêm con (node mới mở với chữ mẫu "Ý mới" được chọn hết), `Ctrl/⌘+Enter`
và `Esc` lưu và thoát đúng một bước undo, `Shift+Tab` tách tại caret, các
phím mũi tên/Home/End chạy caret trong editor. Editor là textarea một dòng
ngữ nghĩa trong node rộng 200px, tự giãn chiều cao tới trần 4 dòng rồi cuộn
trong, từ dài không dấu cách xuống dòng bằng `overflow-wrap:anywhere`, dán
nhiều dòng thì gộp ngắt dòng thành khoảng trắng. Trong lúc IME đang tổ hợp
(`isComposing`/keyCode 229), `Enter`/`Esc`/`Tab`/`Shift+Tab` thuộc về IME và
không lưu, thoát hay tạo Chủ đề. Wheel zoom và pinch bị bỏ qua khi đang gõ;
kéo/pan/bấm ra ngoài vẫn blur lưu đúng một lần; trên di động, nhấp đúp hai
chạm một ngón mở sửa và vùng canvas cuộn để node nằm trên bàn phím ảo.

## PO-CV + PO-CS — Canvas vừa khung hai trục và full-bleed (hoàn thành, ADR 0022/0023)

PO-CV: hàm thuần `fitView(bounds, viewport, insets)` trong lib đo cả hai trục
với inset an toàn 24px hai bên và trên, 72px dưới né dock, căn tâm cây vào
tâm vùng nhìn thấy, kẹp fit [0.3, 1.5] (zoom tay/pinch giữ [0.3, 2.0]).
Áp dụng ở lần đầu tải trên desktop >480px và ở nút Vừa khung mọi bề rộng;
≤480px lần đầu tải giữ PO-M5 (zoom 1.0 neo Chủ đề gốc). Chỉ Bố cục tự động
nới node theo chữ: bề rộng kẹp [200, 320] theo `48 + ký tự dòng dài nhất
× 7px` của ngôn ngữ chính, cột theo độ sâu lấy bề rộng lớn nhất của cột
trước cộng 48px, chiều cao theo số dòng suy từ bề rộng lòng trong (chính
trần 3 dòng rồi truncate kèm tooltip, cộng dòng ngôn ngữ hai khi hiển thị),
nhịp dọc theo chiều cao cây con đo được, cha giữa con đầu/cuối. Bố cục tự
do giữ node 200px và nguyên mọi tọa độ đã lưu; File bản đồ không đổi format;
editor ăn theo bề rộng node của chế độ hiện tại. Xuất PNG/PDF dùng đúng hàm
kích thước thuần theo chế độ đang xem, bounds xuất khớp bounds hiển thị
cùng state (parity test).

PO-LAY4 — Bố cục cân bằng trái-phải (hoàn thành, ADR 0034): thêm `"balanced"`
vào `LayoutMode`, lưu theo từng Bản đồ trên máy này (Library entry), không
vào File bản đồ, không undo. Hàm thuần `balancedLayout` dùng sizing/visibility
của Bố cục tự động; con của Chủ đề gốc cắt tại tiền tố liên tục k sao cho
|chiều cao trái − phải| (đo theo pass dọc autoLayout, gồm khe 18px) nhỏ nhất;
trái mọc ngược sang trái, phải sang phải, cha giữa con đầu/cuối, chuẩn hoá
góc.min (24,24), topic ẩn giữ tọa độ. Chuyển sang Balanced thì fit một lần
bằng `fitView` hiện có. Kéo-thả giữ luật `applyDrop` hiện có; thả trống ở
mode tự động không ghi tọa độ. PNG/PDF parity: cùng `nodeSizeFor`, connector
từ cạnh gần con hơn, bounds xuất = bounds hiển thị (test parity). Tỏa tròn
(radial) hoãn sang đợt sau theo ADR 0034.

PO-RADIAL — Bố cục tỏa tròn (hoàn thành, ADR 0035): thêm `"radial"` vào
`LayoutMode`, lưu per-Bản-đồ trên máy (Library entry) giống Balanced, không
vào File bản đồ/undo/fallback `"auto"`. Hàm thuần `radialLayout` dùng
sizing/visibility của Bố cục tự động (nhánh thu gọn = 1 lá, topic ẩn giữ tọa
độ đã lưu); cung mỗi Nhánh tỉ lệ số lá nhìn thấy, bắt đầu −90° (đỉnh) quét
theo chiều kim đồng hồ, node tại góc giữa cung, chữ nằm ngang không xoay;
bán kính vòng dồn theo đường kính vòng (max width/height của `nodeSizeFor`)
cộng khe 18px; chuẩn hoá góc min (24,24). Đổi sang tỏa tròn thì fit một lần
bằng `fitView` hiện có; luật ≤480px giữ nguyên. Kéo-thả giữ `applyDrop`:
thả lên Chủ đề khác = re-parent; thả trống ở mode tự động không ghi tọa độ
(ở tỏa tròn là thao tác cấu trúc, không reorder theo x/y). PNG/PDF parity:
cùng `radialLayout`+`nodeSizeFor`, bounds xuất = bounds hiển thị, connector
tâm-tâm. Giới hạn v1 đã biết: không xử va chạm xuyên cung.

PO-HULL — Đường biên nhánh (hoàn thành, ADR 0036): hàm thuần `branchHulls`
suy đường bao (padding 12px) cho mỗi Nhánh cấp 1 có ≥2 node đang hiển thị
(`visibleTopics` theo mức chi tiết + thu gọn); Nhánh thu gọn/lá và cấp ≥2
không có đường biên lồng. Chỉ vẽ ở Bố cục tự động + Bố cục từ trên xuống —
**không** ở Bố cục tự do/Balanced/Tỏa tròn (balanced/radial nay đã có nhưng
ngoài phạm vi mặc định, cần quyết định riêng; ADR 0036 ghi rõ). Toggle
"Đường biên nhánh" trong menu Hiển thị, mặc định **bật**, nhớ per-Bản-đồ
per-device (`kwanmind.hull.v1`), không vào File bản đồ/undo/cloud. Token
`--hull-line`/`--hull-fill` single-source trong `tokens.css` +
`STAGE_EXPORT_PALETTES` (parity test), custom canvas style có field xuất
tương ứng (thiếu → fallback `--edge`/`line`, style cũ không bị loại). PNG/PDF
vẽ hull đúng trạng thái toggle lúc xuất, padding hull nằm trong bounds xuất.
Hull không phải đối tượng: `pointer-events: none`, click xuyên chọn node bên
dưới, lasso chỉ tính node; khóa sửa (ADR 0025) hull vẫn hiển thị.

PO-CS: khung app `.km-main` bỏ `max-width:1120px` và padding cũ về 0 cộng
safe-area (trên/trái/phải), cao 100dvh dạng flex cột; stage lấp phần còn lại
của viewport sau Header in-flow (Header giữ padding riêng 16px desktop /
8px hẹp bằng token spacing), bo góc về 0 bằng token `--radius-stage: 0`,
bỏ viền inset; nền khung app là `var(--stage-bg)` theo canvas style, stage
trong suốt trên nền đó nên không còn seam; dock fixed overlay giữ nguyên.
Fit đo từ stage đã full-bleed với các inset PO-CV giữ nguyên số. Đổi cỡ,
xoay máy, mở/đóng Ngăn hay Focus không tự fit lại mà giữ điểm tâm nhìn theo
tọa độ cây, trừ thay đổi chiều cao <80px do thanh URL mobile thì bỏ qua
hoàn toàn. Focus mode full-bleed bốn cạnh; Ngăn docked desktop vẫn thu hẹp
stage trong cột grid như ADR 0009.

## PO-MB — Mobile outline-first và editor trên bàn phím ảo (hoàn thành, ADR 0024)

PO-MB3 supersede một phần có điều kiện PO-M5: ở lần đầu tải ≤480px, hàm thuần
`shouldOpenOutlineFirst(bounds, stage)` trong `src/lib/mindmap.ts` so bounds
hiển thị hiện hành (đúng layout/bounds thuần theo Bố cục đang xem, gồm cả
nhánh thu gọn) ở zoom 1.0 với stage: cao hơn `OUTLINE_FIRST_HEIGHT_RATIO`
2.2 lần chiều cao stage hoặc rộng hơn `OUTLINE_FIRST_WIDTH_RATIO` 3 lần bề
rộng stage thì mở ở Dàn ý; đúng ngưỡng biên vẫn là Canvas. Quyết định chỉ áp
một lần lúc tải đầu trong phiên: xoay máy/đổi cỡ, chuyển Bản đồ trong Thư
viện sau đó hay bấm Vừa khung không tự đổi view, và người dùng bấm tay sang
Bản đồ/Dàn ý luôn thắng. Nếu mở Dàn ý do điều kiện này, lần chuyển sang Bản
đầu bằng tay áp đúng PO-M5 (zoom 1.0 neo Chủ đề gốc) thay vì fit-bounds; nút
Vừa khung sau đó vẫn fit hai trục như PO-CV ở mọi bề rộng. Cây vừa giữ nguyên
PO-M5 ở lần đầu tải.

PO-MB4 lát mobile của PO-TY: Typing đã có sẵn effect cuộn stage theo
`visualViewport` khi editor mở (`kbInset`/`vvHeight`, kể cả khi bàn phím mở
sau khi editor đã mở) nên batch này không làm lại; phần còn thiếu được kiểm
chứng trên node ở mép dưới màn hình và vá đúng ba điểm: giới hạn cuộn dùng
đáy vùng nhìn thấy gồm `offsetTop` của visualViewport, effect cuộn chạy lại
khi textarea tự giãn theo chữ đang gõ, và canvas nới thêm đúng `kbInset`
phòng cuộn trong lúc sửa (padding đáy cố định 80px không đủ đưa node đáy lên
trên bàn phím cao). Không đổi bảng phím PO-TY, không đổi textarea tự giãn.
Ngoài phạm vi: tìm trong Thư viện (park PO-LIB5), dock/toolbar/Header, Lock,
Drive/Pomodoro/Presentation/OPML/Thay chữ.

## PO-FR — Tìm và thay thế toàn Bản đồ (done, no new ADR)

Thay chữ hàng loạt là thao tác sửa model (không phải lọc view như tìm Dàn ý
PO-E), một lần Thay tất cả đúng một `commitMap`/một bước Hoàn tác. Hàm thuần
`countFindReplace`/`applyFindReplace` trong `src/lib/mindmap.ts` (dùng lại
`foldWithMap`) quét trái→phải không chồng lấp trên `Topic.text` của mọi Chủ đề
gồm Chủ đề gốc, mọi Mức và nhánh thu gọn, bất kể lọc Việc chưa xong, trong một
ngôn ngữ Bản đồ đang chọn (`curLang`) duy nhất — Định nghĩa, ngôn ngữ còn lại
và tên Bản đồ nguyên vẹn từng ký tự. Mặc định gấp đ→d/bỏ dấu/không phân biệt
hoa thường và ánh xạ khoảng khớp ngược về chữ gốc có dấu; checkbox “Chính xác
từng chữ” bật thì phân biệt cả hoa thường lẫn dấu. Cấm regex: chuỗi tìm luôn là
chữ thường, đếm cho trước bằng thống kê của apply cùng đầu vào (nhiều chỗ trong
một Chủ đề tính đủ, `ana` trong `banana` = 1). Thay bằng rỗng xóa cụm được
phép, nhưng Chủ đề cho kết quả trim rỗng bị bỏ qua giữ nguyên tên và tính vào
skipped; kết quả thay xong trim hai đầu, giữ khoảng trắng giữa câu; không khớp
trả nguyên trạng tham chiếu cũ, không tốn bước undo.

Panel riêng `FindReplacePanel` (không nới thanh Dàn ý) mở từ lệnh palette
“Tìm và thay thế…” (vắng mặt khi Lock mode và trong Chế độ tập trung) và nút
“Thay thế…” cạnh ô tìm trong Dàn ý (vắng mặt khi khóa): hai ô Tìm/Thay bằng,
checkbox Chính xác từng chữ, dòng đếm sống `{n} chỗ khớp trong {m} Chủ đề.`,
dòng phạm vi “Thay trong toàn Bản đồ, gồm Chủ đề đang ẩn.” cùng nhãn ngôn ngữ,
nút Thay tất cả disabled khi 0 khớp thực thay; Enter ở ô Tìm sang ô Thay bằng,
Enter ở ô Thay bằng = Thay tất cả khi enabled; IME composing giữ đếm cũ. Số chỗ
thực thay > 20 hiện hộp xác nhận ghi rõ số chỗ/số Chủ đề trước khi áp. Esc đóng
từng lớp (xác nhận trước, panel sau, focus về nút đã mở). Wrapper trong
`src/lib/studio.ts` (`replaceAllSession`/`countFindReplaceSession`) bọc commit
một bước và loại Chủ đề đang sửa khỏi đợt (tính vào skipped); sau thay giữ
nguyên chọn/`multi`/`linkFrom`, panel giữ mở và đếm lại trên dữ liệu mới.
Thông báo `aria-live` đúng mẫu VI/EN: đã thay / không khớp / bỏ qua. Đang Lock
mode lệnh bị disable hẳn — không mở panel, không xem trước, không đường dẫn tới
commit (gate ở cả panel, `replaceAllSession` và `commitMap`). Không cần ADR mới
(PO-FR12): tiền lệ PO-E8, phép thuần trên model đã có undo một bước.

## Chia sẻ Bản đồ chỉ-đọc bằng liên kết (PO-SH, ADR 0037)

**PO-SH1**: Tạo liên kết từ panel File: xác nhận cảnh báo riêng tư trước
("Bất kỳ ai nhận liên kết này đều xem được toàn bộ chữ… không có hạn dùng
và không thu hồi được"), rồi mã hoá `base64url(deflate(JSON))` bằng
`CompressionStream` có sẵn — payload `formatVersion: 1` chỉ gồm tiêu đề,
ngôn ngữ, Chủ đề (chữ, Định nghĩa, cha, Mức, vị trí, Biểu tượng, Liên kết
ngoài, Hình dạng) và Liên kết chéo; tuyệt đối không Tiến độ, voice, khoá app.
**PO-SH2**: Trần 8.000 ký tự ở fragment đã mã hoá (`SHARE_MAX_CHARS`); vượt
trần báo lỗi và gợi ý xuất File bản đồ/OPML thay vì tạo link bị cắt.
**PO-SH3**: Mở `#map=` giải mã phía client, xem thuần chỉ-đọc (không sửa,
không tự ghi Thư viện); link sai/hỏng báo lỗi và Bản đồ hiện tại nguyên vẹn.
**PO-SH4**: Nút "Lưu bản vào Thư viện" mới tạo Bản đồ độc lập trong Thư viện
của origin đang mở.
**PO-SH5**: Không hết hạn, không thu hồi — UI tuyên bố rõ ở cả lúc tạo và
lúc xem; hết hạn/thu hồi thật, link ngắn, đếm lượt xem là phase sau cần
backend, quyết định riêng.

## Ảnh trong node (PO-IMG, ADR 0038)

**PO-IMG1**: Mỗi Chủ đề tối đa 1 ảnh ở v1, chỉ từ file picker/camera của
thiết bị — không nhận URL ngoài ở bất kỳ ô nhập nào.
**PO-IMG2**: Ảnh được resize cạnh dài ≤1600px, re-encode JPEG (bỏ EXIF/GPS
theo cấu trúc canvas), trần 2 MB/file sau resize; app copy file vào media
store của thiết bị (IndexedDB `kwanmind-media`, adapter trong
`src/lib/node-image.ts`), node chỉ giữ `im` = {r,h,b,w,ht,m} — không bao giờ
base64 trong File JSON.
**PO-IMG3**: Ngân sách tổng ảnh của một Bản đồ là 50 MB; vượt ngưỡng hiện
cảnh báo trong Ngăn chi tiết, không chặn cứng.
**PO-IMG4**: OPML xuất chỉ attribute `imageRef` tuỳ chọn, không kèm file;
import OPML để node không ảnh. PNG/PDF nhúng ảnh đã resize thành strip
64px trên đầu node — kênh chia sẻ ảnh duy nhất.
**PO-IMG5**: Import File có `im` không hợp lệ (ref không phải tên file
tương đối thuần, hash sai định dạng, >2 MB, >1600px, mime lạ) thì bỏ ảnh,
báo trong `skippedImages`, Bản đồ vẫn tải. Thiếu blob trên thiết bị đang
mở thì node hiện không thumbnail, không fetch mạng.

## File đính kèm vào Chủ đề (PO-ATT, ADR 0042)

**PO-ATT1**: Mỗi Chủ đề tối đa 10 file: ảnh PNG/JPEG/WebP + PDF, từ file
picker của thiết bị. Liên kết ngoài (`u`, ADR 0032) vẫn là loại URL riêng.
**PO-ATT2**: Trần 10 MB/file; metadata lưu tuỳ chọn trong File bản đồ ở
field `at` = {i,r,k,n,m,b,h,c?} (id, ref tương đối `att-…`, kind, tên,
mime, bytes, SHA-256, createdAt) — không bao giờ base64 trong JSON.
**PO-ATT3**: Blob copy nguyên bản vào media store của thiết bị
(IndexedDB `kwanmind-media`, `storeAttachment` trong
`src/lib/node-image.ts`) như Ảnh trong node (ADR 0038); không resize,
không re-encode, không claim bóc EXIF. Blob không sync mây: máy thiếu
blob hiện tên file + "chưa có trên máy này", không fetch mạng.
**PO-ATT4**: Ngân sách chung ảnh + file đính kèm của một Bản đồ là
50 MB, vượt ngưỡng cảnh báo không chặn cứng (`mediaOverBudget`).
**PO-ATT5**: File JSON xuất chỉ metadata; OPML xuất chỉ attribute
`attachmentRefs` (tên ref tương đối), nhập OPML để Chủ đề không file
đính kèm. Riêng tư mặc định: không vào link chia sẻ chỉ-đọc (ADR 0037).
**PO-ATT6**: Nhập File có `at` không hợp lệ (ref/hash sai, >10 MB,
mime/kind lạ, id trùng, vượt 10 file/Chủ đề) thì bỏ mục đó, báo trong
`skippedAttachments`, Bản đồ vẫn tải. Ảnh hiện thumbnail trong Ngăn
chi tiết; PDF mở bằng viewer hệ thống qua object URL.

PO-HIST — Bảng lịch sử thay đổi (ADR 0041): cột dọc mới nhất trước, mỗi Bước thay đổi có giờ + nhãn suy từ diff (Thêm/Sửa chữ/Xóa/Chuyển/Thay đổi + tên Chủ đề), bước Hiện tại đánh dấu, phần tương lai (redo) mờ/tách riêng. Bấm bước = `jumpToSession` qua undo/redo, không hỏi xác nhận; đang khóa chỉ xem. Lưu localStorage `kwanmind.history.v1:<mapId>` tối đa 60 bước/~5 MB FIFO, hết quota báo một lần/phiên (toast + banner panel, ADR 0041 Amendment) và tiếp tục chỉ-RAM tới khi Xuất/Dọn; cảnh báo 80% (>=48 bước hoặc >=4MB) bằng dòng trạng thái trong panel + toast một lần/phiên/Bản đồ; nút Bỏ bớt lần sửa cũ — Bản đồ không đổi (còn 30 lần sửa, PO plain wording 2026-12-10: chỉ đổi chữ phụ chú/nút/toast, bỏ RAM/bước/trần), Lưu lịch sử ra file JSON tay có xác nhận riêng tư, đặt giữ lại 60/120 lần sửa khi app còn mở theo Bản đồ trong panel (persisted giữ 60 lần sửa/~5MB); tuyệt đối không vào File bản đồ/Drive. Có nút Xóa lịch sử. Panel UI lõi tải lười dynamic import lần đầu mở, không qua ADR 0027. Hàm thuần trong `src/lib/studio.ts`: `diffHistoryLabel`, `historyTimeline`, `jumpToSession`, `serializeHistory`/`applyStoredHistory` + test trong `studio.test.mjs`.

CTA labels (ADR 0044): header/dock/floatbar icon buttons carry short visible text by default (not gated on Easy Read), `--control-min` is 48px, the node collapse ring keeps 16px visuals with a 48px hit area, the multi badge is `×n`, and “File bản đồ” is named “Nhập/Xuất file bản đồ” (Import/export map file).
- **Cùng xem Bản đồ (ADR 0043):** xuất trang chỉ-đọc `.html` tự chứa (gói lazy `share-view`, tải khi bấm xuất) cho người nhận xem không cần app — đường thay thế khi liên kết `#map=` vượt giới hạn. Cùng xem không đồng bộ qua folder Drive/Dropbox/iCloud của chính người dùng (ADR 0006/0026, last-save-wins) đã có sẵn và không được gọi là live. Presence/con trỏ live, đồng sửa đồng thời, phân quyền phía server, bình luận realtime: PARK chờ Worker tự triển khai của người dùng (ADR 0017), không giả lập phía Pages tĩnh.

PO-PUB — Xuất bản trang web tĩnh (ADR 0044): gói lazy `feature-publish-web` (manifest `publish-web`, cổng `enabledWhen`, dynamic import khi mở Publish; core bundle không đổi, rollback = pin gated false). `buildPublishedHtml` trong `src/lib/publish-web.ts`: 1 Bản đồ = 1 file `.html` tự chứa — CSS/JS inline từ brand tokens, Định nghĩa sau reveal `<details>`, ô kiểm tra chỉ trong phiên (không localStorage app state), `speechSynthesis` trình duyệt (không cloud voice/key), ảnh nhúng `data:image/…` đã validate, audio chỉ khi bật tuỳ chọn (mặc định TẮT, cảnh báo >10 MB/trang); chữ người dùng escape toàn bộ, không Tiến độ/sync/key. Batch: `buildPublishBatch` + `buildZip` (STORE, CRC32) gồm `index.html` + mỗi Bản đồ một file `{slug}-{id8}.html` + `manifest.json` (`PUBLISH_FORMAT_VERSION=1`). Phân biệt với ADR 0043 `share-view`: snapshot tối giản không script để xem thay liên kết. V1 chỉ tải xuống; người dùng tự đưa lên GitHub Pages/host tĩnh.

PO-TRASH — Thùng rác Bản đồ (ADR 0053): Xóa ở Thư viện = chuyển vào Thùng rác trên máy (`trashedAt` trong `LibraryState`, khóa `kwanmind.maps.v2`), ẩn khỏi danh sách/tìm/lọc màu/đếm thường; giữ 30 ngày (hiển thị ngày hết hạn cụ thể `dd/mm/yyyy` = `trashedAt + TRASH_RETENTION_MS` ở mỗi dòng, đầu mục và hộp hỏi Xóa — ADR 0054) rồi tự Xóa hẳn khi mở app; Xóa hẳn ở cuối hàng, sau đường kẻ cách Khôi phục ≥24px, nút chữ màu `var(--danger)` (đo ≥7:1) kèm biểu tượng thùng rác; bấm lần 1 mở xác nhận hai bước tại chỗ (focus “Giữ lại”, Esc hủy, không gõ tên/ấn giữ), bấm lần 2 ở vị trí thấp nhất mới xóa thật; dưới nút có dòng “Không cần xóa ngay — qua ngày hết hạn, app tự xóa” (ADR 0053 amendment lần 12). Toast ngay sau Xóa có nút Hoàn tác bằng chữ ≥48px; mục "Thùng rác" là dòng riêng full-width ≥48px ngay dưới hàng Bản đồ mới/Từ mẫu (cả mobile), luôn hiện kể cả khi trống, badge (n) chỉ khi n>0 đếm toàn bộ rác không lọc theo tìm/lọc màu; mở rộng luôn có hint 30 ngày, mỗi dòng nêu "còn X ngày" cạnh ngày xóa, kèm Khôi phục / Xóa hẳn ≥48px (ADR 0053 amendment). Khôi phục giữ `id`, về thư mục cũ nếu còn (không còn thì gốc), không tự mở. Sàn: luôn ≥1 Bản đồ chưa rác — xóa Bản đồ duy nhất thì app tạo Bản đồ trống mới. Cloud link chỉ bị hủy lúc Xóa hẳn/hết hạn, file mây thật không bao giờ bị xóa bởi app (ADR 0012); xung đột khi Lưu lại đi luồng có sẵn. Xóa thư mục không vào Thùng rác (ADR 0020 giữ nguyên, confirm nêu số Bản đồ về gốc). Hàm thuần `trashLibraryEntry`/`restoreLibraryEntry`/`purgeExpiredTrash` trong `src/lib/mindmap.ts`.

PO-MORE-DENSITY — Menu ⋯ (ADR 0060): hàng Mở rộng/Thu gọn tất cả bị tắt hiện lý do ngay trên hàng (`— đã mở hết` / `— đã thu gọn hết` / `— bản đồ chưa có nhánh`, khóa `alreadyExpanded`/`alreadyCollapsed`/`noBranchesYet` VI+EN) kèm `title` và `aria-label`, dùng `aria-disabled` thay `disabled` thuần nên vẫn focus được bằng bàn phím; click hàng đã tắt không đóng menu và không chạy lệnh; palette ⌘K hiển thị cùng lý do cạnh tên lệnh. Ba toggle tùy chọn (Pomodoro, TTS, Due) nằm trong trang con `Hẹn giờ • Nghe đọc • Nhắc hạn ›` (khóa `extraTools`, PO plain wording 2026-12-10) cùng popover với nút Back, Esc/scrim lùi một bước focus về hàng đó; lệnh thao tác bản đồ và Xuất PNG/PDF/File ở lại trang chính. `.km-pop` có `max-height: min(calc(100dvh - 120px), 640px)` + `overflow-y: auto` + `overscroll-behavior: contain`.

PO-MORE-PILL (ADR 0061): ba toggle tùy chọn trong trang con Hẹn giờ • Nghe đọc • Nhắc hạn có pill On/Off cuối hàng (VI: Bật/Tắt, EN: On/Off) với role=switch + aria-checked, bỏ hậu tố ': On/: Off'; bấm toàn hàng bật ngay và mở panel tính năng, tắt ngay không mở panel, không dấu ›. Lock editing chỉ điều khiển ở Top Bar (nhãn hành động kế tiếp), bỏ hàng Lock khỏi ⋯; chip màn hẹp/banner giữ chỉ-đọc từ cùng một locked.
