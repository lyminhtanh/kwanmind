# On intermediary static hosts, folder sync replaces Drive OAuth

**Status:** PO decision (docs-only; implementation is a follow-up batch). Supersedes nothing; it scopes ADR 0026. ADR 0006 (the person's own cloud folder, no Kwanmind server), ADR 0012 (one cloud file per Bản đồ, explicit save) and ADR 0026 (Drive as a second backend on registered origins) stand, with the additions below.

## Context (verified in code, 2026-12-11)

- The primary deploy is Cloudflare Pages (`kwanmind.pages.dev`), an intermediary static host. Google OAuth sign-in (`src/lib/drive/auth.ts`, `isDriveOriginSupported`) is registered only for `kwanmind.vercel.app`, `lyminhtanh.github.io` and `localhost`/`127.0.0.1`; a *.pages.dev origin cannot be registered, so Drive OAuth cannot work there (nor on arbitrary Vercel previews or GitHub Pages forks).
- A folder/file mechanism already exists and is reused, not rebuilt: per-Bản đồ File System Access links (`src/lib/cloud-link.ts`, backend `"fsa"`, handle persisted in IndexedDB, one cloud file per Bản đồ, normalized content trace at open/last-save for conflict checks), the open/save file pickers and permission re-request (`src/components/mindmap-studio.tsx`: `showOpenFilePicker`/`showSaveFilePicker`, `queryPermission`/`requestPermission` with `{mode:"readwrite"}`). Today that path is *manual save only* — the guide passages state the file "only changes when you press Save, never by itself" (`src/lib/guide/passages.ts`).
- Glossary terms locked for UI copy: **File bản đồ** (the JSON form of a Bản đồ), **Thư viện**, **Thư mục Kwanmind trên Drive** (the visible `Kwanmind/` folder; avoid "Thư mục đồng bộ" for *that* folder because it is not a sync folder), **Tài khoản Google** (avoid "Gmail"). On this path the chosen device folder is **not** named "Thư mục Kwanmind trên Drive" — see §2.

## Decision

### 1. Intermediary-host detection by hostname; manual override allowed

Detection is by served hostname only (no UA/referrer/user-agent guessing), evaluated once at startup:

- **Intermediary static host** when the hostname ends in `.pages.dev`, `.vercel.app`, or `.github.io` (this includes `kwanmind.pages.dev`, `kwanmind.vercel.app`, `lyminhtanh.github.io/kwanmind`). On these hosts the sync-mode default is *folder mode* (§2) and Drive OAuth actions are hidden (not merely disabled-greyed: a dead OAuth button reads as a bug).
- **OAuth-capable origin** when `isDriveOriginSupported(hostname)` is true today (`kwanmind.vercel.app` is listed there too — note the overlap: `kwanmind.vercel.app` matches both rules; if it is also a registered OAuth origin, OAuth wins there, folder mode remains a manual choice). `localhost` and `127.0.0.1` keep OAuth (development); folder mode is also available manually on localhost.
- **Custom domain / any other hostname:** treated as OAuth-capable *only if* that origin is registered in the Google OAuth client and its client ID is configured; otherwise folder mode. (A custom domain is not automatically folder mode — the owner registering it re-enables OAuth, §6.)
- **Manual override:** the person can always switch sync mode manually in the sync settings (Cloud section, §2) on any host, and the choice is stored per device (never in the File bản đồ, so it does not travel with the map). This covers the `*.vercel.app` overlap and preview deploys. The detected mode is *shown* ("Đang dùng: thư mục trên máy này / Using: a folder on this device") so the switch is never silent.

### 2. Folder mode replaces the Drive OAuth entry point

Where the Google Drive / `Tài khoản Google` section sits today (the cloud-link area reached from the Map file panel / cloud status), folder mode shows instead, in this order:

1. **Choose sync folder** button (≥48px target, visible label, not icon-only) — opens the directory picker (`showDirectoryPicker`) where available, else the existing per-map file picker flow (§4). The person may point it at the local Google Drive folder (e.g. `Google Drive/My Drive/Kwanmind/` on the device, wherever the Drive-for-desktop client put it); the app never assumes a path and never writes outside the folder the person picked.
2. **Current folder name** once chosen, plus per-Bản đồ link state reusing the existing cloud icon/status (clean/dirty/saving/failed) — no new status vocabulary.
3. **Hint (locked copy, Glossary terms):**
   - VI: "Chọn thư mục này để đồng bộ: trỏ tới thư mục Google Drive trên máy này (ví dụ thư mục Kwanmind trong Google Drive). Mỗi Bản đồ nằm trong Thư viện sẽ lưu một File bản đồ vào thư mục đó và tự đồng bộ khi bạn sửa — không cần Tài khoản Google trong app."
   - EN: "Point this at your Google Drive folder on this device (for example the Kwanmind folder in Google Drive). Each Bản đồ in your Library keeps one File bản đồ in that folder and syncs itself when you edit — no Google account sign-in in the app."
   
   (The Drive-for-desktop folder, not **Thư mục Kwanmind trên Drive** created via API: the hint must not use that term, per Glossary `_Avoid_: Thư mục đồng bộ` for it.)
4. **Switch back manually** link: "Dùng Google Drive (OAuth) thay thế" / "Use Google Drive (OAuth) instead" — visible only where OAuth is actually supported (§6); hidden on unregistered intermediary hosts.

Folder mode writes the same normalized File bản đồ JSON into the chosen folder, one file per Bản đồ, named once at link time (as today for FSA links), created inside the chosen folder if missing — reusing `cloud-link.ts` records (new `backend: "folder"` record or a directory handle + file handle pair; implementation choice, the *interface* — one link, content trace, derived sync state — is ADR 0026's and does not change).

### 3. Automatic sync on edit (folder mode only)

- **Trigger:** any edit that changes the Bản đồ's persisted state (the same signal that autosaves to device browser storage today), plus link/create/rename of the linked file. No auto-upload in Drive-OAuth mode — ADR 0012's explicit save and ADR 0026 stand there; auto-sync is a folder-mode behaviour, stated in the hint UI ("tự đồng bộ khi bạn sửa") so it is never a surprise.
- **Debounce:** 2 seconds after the last edit, coalescing bursts (typing, drags); a write in flight queues one trailing write with the newest content, never parallel writes to the same file.
- **Conflict:** reuse the existing content trace (`cloud-link.ts`: normalized content at open/last-save). Before each write, re-read the linked file; if its normalized content differs from the trace, another device/app changed it since last save → **do not overwrite silently**: keep the local copy, show the existing overwrite-confirmation ("file changed elsewhere — overwrite / keep mine / open theirs"), last-save-wins only after that explicit confirm, never a merge (ADR 0006/0026 unchanged). If the file was deleted in the folder, recreate it on next sync and say so in the status line.

### 4. Browsers without File System Access (Safari, Firefox, mobile)

No directory picker, no persistent handle → automatic folder sync is impossible; do not fake it. Fallback is today's manual path, shown plainly:

- The **Choose sync folder** button is replaced by **Save a copy / Open a copy** using download/upload of the File bản đồ (existing "Export PNG/PDF/import" affordances already teach sandbox-file download/upload in these browsers), with copy: VI "Trình duyệt này chưa chọn được thư mục: hãy tải File bản đồ xuống thư mục Google Drive trên máy, hoặc tải lên để mở. Đồng bộ tự động chỉ có trên trình duyệt hỗ trợ chọn thư mục." / EN "This browser cannot pick a folder: download the File bản đồ into your Google Drive folder on this device, or upload it to open. Automatic sync needs a browser that can pick a folder."
- One language at a time (per user language), ≥17px body text, ≥48px targets, named button (never a bare icon) — existing app standards.
- Mobile is included here honestly: if the platform browser lacks FSA (notably iOS Safari), the user gets manual copy, not a broken picker. (Open question Q2 below.)

### 5. Permission revoked / lost mid-session

Handles do not survive: browser restart without permission, folder moved/deleted, permission denied, Drive client uninstalled (folder gone):

- On any failed read/write or `queryPermission` ≠ `granted`, stop auto-sync for that Bản đồ at once, keep editing locally (autosave to device storage continues), and show the cloud status as failed with a plain reason line, e.g. VI "Chưa đồng bộ được: app đã mất quyền vào thư mục. Chọn lại thư mục để tiếp tục đồng bộ." / EN "Not synced: the app lost access to the folder. Choose the folder again to resume syncing." — reusing the existing `requestPermission` re-ask where the browser allows it (a user gesture is required; the button click provides it).
- Never delete or overwrite the folder's file to "recover"; never silently unlink. "Chọn lại thư mục" re-picks; existing per-map links whose files are found in the new folder by recorded file name re-link with the trace check of §3, others prompt to link fresh.

### 6. Returning to Drive OAuth on a custom domain

When the app is served from an origin that *is* registered (custom domain added to the Google OAuth client, client ID configured, or back on `kwanmind.vercel.app`/`lyminhtanh.github.io` as today):

- The Drive OAuth section returns automatically (§1 detection), and the person may switch back via the same manual toggle (§2.4); stored choice is per device, so a phone on `kwanmind.pages.dev` can stay in folder mode while a laptop on the custom domain uses OAuth — both write the same File bản đồ format, conflict rules identical (§3's trace check applies to whichever backend is active; a map has at most one active backend at a time, ADR 0026).
- Switching backend does not move files: the previous backend's file stays where it is; the new link is created/pointed fresh and the old link is unlinked on confirm (deleting a map in the Library only unlinks, never deletes the cloud file — unchanged).

**Cost:** zero infrastructure. No Kwanmind server, no client secret, no per-user Worker required for sync — the Google Drive desktop client (user-installed, free tier) does the actual cloud replication, which is exactly ADR 0006's "my cloud, just works" on hosts where OAuth cannot be registered. Multi-device strength comes from that folder being cloud-backed on each device; last-save-wins with confirm, no merge, no realtime collaboration (unchanged trade-offs).

## Open questions (not decided here — do not invent in implementation)

- **Q1.** Exact backend record shape: new `backend:"folder"` (directory handle + file name) vs reusing `"fsa"` with a file handle obtained from the directory. Either preserves the ADR 0026 interface; pick in implementation by least churn in `cloud-link.ts`.
- **Q2.** iOS/iPadOS Safari and Android Chrome FSA status per current browser versions — verify at implementation time; §4 copy must name the actual limitation found, not this ADR's assumption.
- **Q3.** Whether previews (`*.vercel.app/preview-*`, Cloudflare preview subdomains) get folder mode by the suffix rule alone (§1 says yes) — confirm no share-link/preview flow depends on OAuth being merely hidden.
- **Q4.** Debounce value (2s, §3) is a PO default, flagged revisitable after dogfood on slow Drive-sync folders (a folder mid-upload read back may read stale → trace check must tolerate "file locked/being written by the Drive client" without a false conflict; handling to be specified in implementation ticket).

## Consequences

- Implementation touches: hostname/mode detection (near `isDriveOriginSupported`), the cloud section UI + guide passages (locked copy above), folder picker + auto-sync write path behind the existing cloud-link interface, and the §4/§5 fallback/status states. No change to the File bản đồ format, no server, no secrets.
- ADR 0026 remains correct on registered origins; this ADR adds the intermediary-host branch. If a future self-hosted Worker path (ADR 0006 "revisited only if folder path proves unusable") is ever built, it slots in as a third backend behind the same interface.
