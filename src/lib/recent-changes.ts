// Recent-changes data + last-seen helper (ADR 0113). Pure, no React.
// Entries are seeded by hand from CHANGELOG.md on main (1.2.0 released
// 2026-12-11, plus the Unreleased items merged by 2026-12-12). When a new
// release lands, append its entries here (version itself comes from
// package.json via NEXT_PUBLIC_APP_VERSION in next.config.ts).

export type RecentChangeKind = "feature" | "fix";

export interface RecentChange {
  /** ISO date YYYY-MM-DD; rendered DD/MM/YYYY in the dialog. */
  date: string;
  kind: RecentChangeKind;
  textVI: string;
  textEN: string;
}

const d = (date: string, kind: RecentChangeKind, textVI: string, textEN: string): RecentChange => ({ date, kind, textVI, textEN });

// Unreleased-on-main items carry the date this dialog shipped (2026-12-12);
// 1.2.0 items carry the 1.2.0 release date from CHANGELOG.md (2026-12-11).
export const RECENT_CHANGES: RecentChange[] = [
  d("2026-12-14", "feature", "Mobile: nút sửa ô >=48px, chữ Đã lưu và thẻ Welcome vừa 360px (#534); màn Hiển thị trần 640px (PO-M3/M4/M5, #532)", "Mobile: editor targets >=48px, saved text and Welcome card fit at 360px (#534); Display capped at 640px (PO-M3/M4/M5, #532)"),
  d("2026-12-14", "fix", "Ngăn chi tiết có segmented EN|VI; phím Dàn ý và Jump to Map nháy nút an toàn (#530, #531)", "Detail panel offers EN|VI segmented; Outline keys and Jump to Map focus safely (#530, #531)"),
  d("2026-12-14", "fix", "Kéo-thả bằng cảm ứng và dẫn hướng cây bằng bàn phím (#533)", "Touch hold+slide reparent drag and keyboard tree navigation (#533)"),
  d("2026-12-13", "feature", "6 Bảng phong cách vẽ đúng mẫu: Meadow, Toy room, Lantern, Royal, Headquarters và Steamboat (ADR 0122, 0124-0128)", "6 Stylesheets painted spec-exact: Meadow, Toy room, Lantern, Royal, Headquarters and Steamboat (ADR 0122, 0124-0128)"),
  d("2026-12-13", "feature", "App luôn mở ở Bản đồ với mức chi tiết Đầy đủ; không tự hiện Thay đổi gần đây", "App always opens on the map at full detail; Recent changes no longer auto-opens"),
  d("2026-12-13", "feature", "Chia sẻ: người nhận xem chỉ đọc (mobile) và mở bản sao chỉnh sửa được", "Sharing: recipients get a read-only view (mobile) and an editable copy"),
  d("2026-12-13", "fix", "Quay lại app lấy bản mới nhất (PWA, ADR 0120); subtitle bọc tối đa 2 dòng (ADR 0119)", "Returning to the app picks up the newest build (PWA, ADR 0120); subtitles wrap to 2 lines (ADR 0119)"),
  d("2026-12-13", "fix", "Dialog Thay đổi gần đây không còn tự hiện khi mở app; mở tay trong Cài đặt", "Recent changes dialog no longer auto-opens on app load; open it manually in Settings"),
  d("2026-12-12", "feature", "16 Bảng phong cách và nhánh bất đối xứng theo mẫu (ADR 0108/0110)", "16 Stylesheets with asymmetric preset branches (ADR 0108/0110)"),
  d("2026-12-12", "feature", "Dialog Thay đổi gần đây hiện một lần theo phiên bản (ADR 0113)", "Recent changes dialog shown once per version (ADR 0113)"),
  d("2026-12-12", "feature", "Onboarding người dùng mới (ADR 0111)", "New-user onboarding (ADR 0111)"),
  d("2026-12-12", "fix", "Ngăn Thư viện trái và Ngăn chi tiết phải rõ nhãn, dễ bấm trên mobile", "Left Library and right detail panels: visible labels, easier on mobile"),
  d("2026-12-12", "feature", "Bảng phong cách tự đổi Sáng/Tối cho lớp vỏ app khi chưa chọn cứng Gam màu", "Stylesheet follows light/dark for the whole app until you pick a fixed Colour"),
  d("2026-12-12", "feature", "Thẻ ở mép màn hình đưa khung nhìn tới Chủ đề cha/con đã khuất khi đã chọn Chủ đề", "Edge cards jump the view to a selected topic's hidden parent/child"),
  d("2026-12-12", "feature", "Công tắc bật/tắt trong Ngăn chi tiết và menu Xem thêm dễ bấm hơn", "Toggles in the side panel and More menu are easier to tap"),
  d("2026-12-12", "feature", "AI agent trên trình duyệt đồng bộ được Chủ đề song ngữ và đặt phiên học tập (WebMCP)", "Browser AI agents can sync bilingual topics and set study sessions (WebMCP)"),
  d("2026-12-11", "feature", "Bản đồ thu nhỏ (minimap) xem tổng quan và di chuyển nhanh trên bản đồ lớn", "Minimap overview for quick panning on large maps"),
  d("2026-12-11", "feature", "Hẹn giờ tập trung (Pomodoro) đặt phiên 10/25/50 phút", "Focus timer (Pomodoro) with 10/25/50-minute sessions"),
  d("2026-12-11", "feature", "Gửi báo cáo lỗi khi gặp sự cố, chỉ khi bạn đồng ý", "Optional error reports, only with your consent"),
  d("2026-12-11", "feature", "Trang web phát hành chính qua Cloudflare Pages, mở nhanh hơn", "Main site now served from Cloudflare Pages for faster loads"),
  d("2026-12-11", "feature", "Lưu Bản đồ vào Thư mục trên máy (đồng bộ thư mục) trên host tĩnh", "Save maps to a folder on this device (folder sync) on static hosts"),
  d("2026-12-11", "feature", "Cài đặt giao diện gọn hai mục: Gam màu và 10 Bảng phong cách sẵn có", "Tidier two-part appearance settings: Colour plus 10 built-in Stylesheets"),
  d("2026-12-11", "feature", "Bản đồ mẫu “Việt Nam ba miền” làm bản mẫu mở đầu", "Sample map “Viet Nam three regions” as the opening sample"),
  d("2026-12-12", "fix", "Xem trước Bảng phong cách rõ hơn, tên mẫu không bị cụt trên màn hình hẹp", "Clearer Stylesheet previews; names no longer clipped on narrow screens"),
  d("2026-12-12", "fix", "Thanh công cụ nổi tự ẩn khi chạm ra ngoài hay mở lớp phủ khác", "Floating topic toolbar hides when you tap away or open another overlay"),
  d("2026-12-11", "fix", "Nhiều sửa nhỏ trên điện thoại: nút dễ bấm hơn, chữ không tràn màn hình", "Small phone fixes: easier targets, no overflowing text"),
  d("2026-12-11", "fix", "Nhãn trong Cài đặt và Thư viện rõ nghĩa hơn để tìm đúng chỗ bấm", "Clearer labels in Settings and Library"),
];

export function groupRecentChanges(entries: RecentChange[] = RECENT_CHANGES): { feature: RecentChange[]; fix: RecentChange[] } {
  return {
    feature: entries.filter((e) => e.kind === "feature"),
    fix: entries.filter((e) => e.kind === "fix"),
  };
}

/** YYYY-MM-DD -> DD/MM/YYYY (invalid input passes through unchanged). */
export function formatRecentChangeDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

// --- last-seen (show once per version/build) ---
export const RECENT_CHANGES_SEEN_KEY = "kwanmind.recentChanges.seen.v1";

/** Latest entry date (release stamp date); falls back to today-shaped empty. */
export const RECENT_CHANGES_RELEASE_DATE = RECENT_CHANGES.reduce((max, e) => (e.date > max ? e.date : max), "");

/**
 * Footer stamp: `Kwanmind · v{version} ({build}) · {DD/MM/YYYY}`.
 * No build-sha pipeline exists today (ADR 0113), so `({build})` appears only
 * when the deploy sets NEXT_PUBLIC_BUILD_ID; otherwise version + date only.
 */
export function recentChangesStamp(opts: { version?: string; build?: string; dateISO: string }): string {
  const version = opts.version?.trim() || "1.4.1";
  const build = opts.build?.trim();
  return `Kwanmind · v${version}${build ? ` (${build})` : ""} · ${formatRecentChangeDate(opts.dateISO)}`;
}

export function recentChangesSeenStamp(version: string, build = ""): string {
  return build.trim() ? `${version.trim()} (${build.trim()})` : version.trim();
}

/**
 * Show once per version, but never before onboarding settles (audit
 * A-1/B-1 onboarding-2026-12-13): a first-run user finishes/dismisses
 * onboarding first; the dialog then appears once per version. A build-only
 * change within the same version does not re-show it.
 */
export function shouldShowRecentChanges(storedStamp: string | null, currentStamp: string, onboardingDone = true): boolean {
  if (!onboardingDone) return false;
  const cur = currentStamp.trim().split(" (")[0]?.trim();
  if (!cur) return false;
  const stored = storedStamp?.trim().split(" (")[0]?.trim();
  return stored !== cur;
}

export function parseRecentChangesSeen(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as { stamp?: unknown };
    return typeof v?.stamp === "string" && v.stamp.trim() ? v.stamp : null;
  } catch {
    return null;
  }
}

export function serializeRecentChangesSeen(stamp: string): string {
  return JSON.stringify({ stamp: stamp.trim() });
}
