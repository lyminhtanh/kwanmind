// Local how-to guide passages (PO-K6): bundled Kwanmind documentation in
// both UI languages, searched offline with a small term-scoring match.
// No content leaves the device.

import { MAP_EDIT_HINT_EN, MAP_EDIT_HINT_VI, OUTLINE_FILTERED_EDIT_HINT_EN, OUTLINE_FILTERED_EDIT_HINT_VI } from "../key-contract.ts";

export interface GuidePassage {
  id: string;
  titleVi: string;
  titleEn: string;
  bodyVi: string;
  bodyEn: string;
}

export const GUIDE_PASSAGES: GuidePassage[] = [
  {
    id: "add-child",
    titleVi: "Thêm Chủ đề con",
    titleEn: "Add a child topic",
    bodyVi: `Chọn một Chủ đề khi chưa mở ô sửa rồi nhấn Tab để thêm Chủ đề con, hoặc dùng nút + trong thanh công cụ cạnh Chủ đề. Nhấp đúp vào vùng trống trên Bản đồ cũng thêm Chủ đề con ngay tại đó. Nhấn Enter khi chưa mở ô sửa để thêm Chủ đề cùng cấp. Khi đang sửa: ${MAP_EDIT_HINT_VI}.`,
    bodyEn: `Select a topic when not in the editor and press Tab to add a child topic, or use the + button in the floating toolbar beside it. Double-clicking empty space on the Map also adds a child topic right there. Press Enter when not in the editor to add a sibling topic. While editing: ${MAP_EDIT_HINT_EN}.`,
  },
  {
    id: "edit-name",
    titleVi: "Sửa tên Chủ đề",
    titleEn: "Rename a topic",
    bodyVi: `Nhấp đúp vào Chủ đề để sửa chữ. Khi đang sửa: ${MAP_EDIT_HINT_VI}. Esc hủy bản nháp và giữ chữ cũ trên cả Bản đồ lẫn Dàn ý; Ctrl/⌘+Enter hoặc bấm ra ngoài mới lưu chữ đã gõ. Ở Dàn ý đang lọc: ${OUTLINE_FILTERED_EDIT_HINT_VI}.`,
    bodyEn: `Double-click a topic to edit its text. While editing: ${MAP_EDIT_HINT_EN}. Esc discards the draft and keeps the previous text on both the Map and the Outline; Ctrl/⌘+Enter or clicking away keeps the typed text. In a filtered Outline: ${OUTLINE_FILTERED_EDIT_HINT_EN}.`,
  },
  {
    id: "save-map",
    titleVi: "Lưu Bản đồ",
    titleEn: "Save a map",
    bodyVi: "Bản đồ tự động lưu trên máy này vào bộ lưu trình duyệt mỗi khi bạn sửa. Muốn giữ thêm một bản trên mây của chính bạn: liên kết file qua mục File bản đồ trong Xem thêm (⋯), bấm Lưu lên mây — file chỉ đổi khi bạn bấm Lưu, không tự ghi. Ngắt liên kết bằng nút cùng tên trong panel File bản đồ; xóa Bản đồ trong Thư viện chỉ ngắt liên kết, không xóa file trên mây. Thay vì file trên máy này, bạn có thể bấm Lưu vào Google Drive của tôi để app tạo một tệp trong thư mục Kwanmind trên Drive của bạn rồi liên kết Bản đồ với tệp đó.",
    bodyEn: "Your map autosaves to this device's browser storage whenever you edit. To keep a copy in your own cloud folder: link a file from the Map file panel in More (⋯) and press Save to cloud — the file only changes when you press Save, never by itself. Unlink from the same panel; deleting the map in the Library only unlinks, it never deletes the cloud file. Instead of a file on this device, you can press Save to my Google Drive so the app creates a file in the Kwanmind folder on your Drive and links the map to it.",
  },
  {
    id: "open-library",
    titleVi: "Mở Thư viện",
    titleEn: "Open the Library",
    bodyVi: "Bấm nút Thư viện ở góc phải Top Bar (trên màn hẹp ≤480px, nút này nằm trong ⋯ Xem thêm). Trong Thư viện bạn tạo Bản đồ mới, đổi tên, chuyển giữa các Bản đồ và xóa Bản đồ. Chuyển Bản đồ không làm mất liên kết file mây riêng của từng Bản đồ.",
    bodyEn: "Press the Library button at the top-right of the Top Bar (on narrow screens ≤480px it lives in the ⋯ More menu). In the Library you create maps, rename them, switch between them and delete them. Switching maps never loses each map's own cloud file link.",
  },
  {
    id: "map-file",
    titleVi: "File bản đồ",
    titleEn: "Map file",
    bodyVi: "Mở ⋯ Xem thêm rồi chọn File bản đồ để nhập/xuất: nhập từ ô, xuất ra ô, sao chép, hoặc chọn file .json trên máy. File bản đồ giữ mọi ngôn ngữ của Bản đồ và là cách đưa Bản đồ lên thư mục mây bằng tay ở trình duyệt chưa giữ được liên kết file. Xuất PNG và Xuất PDF cũng nằm trong cùng menu ⋯ này.",
    bodyEn: "Open ⋯ More and choose Map file to import/export: type into the box, export into the box, copy, or pick a .json file from your device. The map file holds every language of the map and is the manual way to put a map into a cloud folder in browsers that cannot keep a file link. Export PNG and Export PDF are in the same ⋯ menu.",
  },
];

function fold(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

export interface GuideHit {
  passage: GuidePassage;
  title: string;
  body: string;
}

/** Top-3 passages for a how-to question in the given UI language. */
export function searchGuide(query: string, lang: "vi" | "en"): GuideHit[] {
  const terms = fold(query).trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const scored = GUIDE_PASSAGES.map((p, index) => {
    const title = fold(lang === "vi" ? p.titleVi : p.titleEn);
    const body = fold(lang === "vi" ? p.bodyVi : p.bodyEn);
    const otherTitle = fold(lang === "vi" ? p.titleEn : p.titleVi);
    const otherBody = fold(lang === "vi" ? p.bodyEn : p.bodyVi);
    let score = 0;
    let primaryTerms = 0;
    const titleTokens = new Set(title.split(/[^a-z0-9]+/).filter(Boolean));
    const titleHit = terms.some((t) => titleTokens.has(t));
    for (const term of terms) {
      if (title.includes(term)) {
        score += 3;
        primaryTerms++;
      } else if (body.includes(term)) {
        score += 1;
        primaryTerms++;
      }
      if (otherTitle.includes(term) || otherBody.includes(term)) score += 1;
    }
    return { p, score, index, keep: titleHit || (primaryTerms >= 2 && score >= 4) };
  });
  return scored
    .filter((s) => s.keep && s.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, 3)
    .map((s) => ({
      passage: s.p,
      title: lang === "vi" ? s.p.titleVi : s.p.titleEn,
      body: lang === "vi" ? s.p.bodyVi : s.p.bodyEn,
    }));
}
