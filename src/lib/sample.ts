// ADR 0097 slice 18: blankState/mapTitle/libraryFromMap/sampleLibrary/
// SAMPLE_FILE/sampleState extracted verbatim from ./mindmap.ts.
import { getTopic } from "./tree.ts";
import { parseMindmap } from "./parse.ts";
import type { LibraryState } from "./library.ts";
import type { MapState, MindmapFile } from "./types.ts";

/** A blank map: one root topic, ready to grow. */
export function blankState(lang: string): MapState {
  return {
    nodes: [
      {
        id: 1,
        text: { [lang]: "Ý mới" },
        def: {},
        done: null,
        parent: 0,
        level: 1,
        x: 24,
        y: 24,
        collapsed: false,
        icon: null,
        shape: null,
      },
    ],
    links: [],
    langs: [lang],
    title: {},
    source: "",
    nextId: 2,
  };
}

/** Display name of a map: its title, else its root text, else the fallback. */
export function mapTitle(state: MapState, fallback = "Chưa đặt tên"): string {
  for (const lang of state.langs) {
    const title = state.title[lang]?.trim();
    if (title) return title;
  }
  const root = getTopic(state, 1);
  return (root ? Object.values(root.text)[0]?.trim() : "") || fallback;
}

export function libraryFromMap(id: string, updatedAt: number, state: MapState): LibraryState {
  return {
    entries: [{ id, name: mapTitle(state), updatedAt, state, folderId: null }],
    activeId: id,
    folders: [],
  };
}

export function sampleLibrary(id: string, updatedAt: number, todayISO?: string | null): LibraryState {
  return libraryFromMap(id, updatedAt, sampleState(todayISO));
}

// Bản đồ mẫu mở lần đầu (ADR 0103): "Việt Nam ba miền" — thay bản mẫu Next Token
// Prediction chuyên môn cho người mới. 28 Chủ đề: gốc + 3 miền (Nhãn màu horn/
// lavender/blush + Biểu tượng flag) + 6 tỉnh/thành (Biểu tượng target) + 18 lá
// (Địa danh star / Đặc sản heart / Lễ hội & văn hoá people). Không ảnh chụp (ADR
// 0103 §3), không màu cho tỉnh/thành/lá, không hardcode hex. Định nghĩa tiếng Việt
// đầy đủ dấu ở mọi Chủ đề; en chỉ có ở gốc + 3 miền.
import type { TopicInput } from "./types.ts";
import { addDueDays } from "./due.ts";

const leaf = (vi: string, defVi: string, icon: string): TopicInput => ({
  t: { vi },
  d: { vi: defVi },
  l: 3,
  i: icon,
});

const province = (vi: string, defVi: string, kids: TopicInput[]): TopicInput => ({
  t: { vi },
  d: { vi: defVi },
  l: 2,
  i: "target",
  c: kids,
});

export const SAMPLE_FILE: MindmapFile = {
  title: { en: "Vietnam Through Its Three Regions", vi: "Việt Nam ba miền" },
  source: "demo",
  langs: ["en", "vi"],
  root: {
    t: { en: "Vietnam Through Its Three Regions", vi: "Việt Nam ba miền" },
    d: {
      en: "Three regions — North, Central and South: in each, two emblematic places, with their landmarks, dishes and festivals.",
      vi: "Ba miền Bắc, Trung, Nam: mỗi miền hai nơi tiêu biểu, với địa danh, món ăn và lễ hội đặc trưng.",
    },
    l: 1,
    c: [
      {
        t: { en: "The North", vi: "Miền Bắc" },
        d: {
          en: "The North: the thousand-year-old capital Hanoi and the bay of Ha Long.",
          vi: "Miền Bắc — nơi có thủ đô Hà Nội ngàn năm và vịnh Hạ Long.",
        },
        l: 1,
        col: "horn",
        i: "flag",
        c: [
          province("Hà Nội", "Thủ đô Việt Nam trên ngàn năm lịch sử, bên sông Hồng.", [
            leaf("Phố cổ và hồ Hoàn Kiếm", "36 phố phường buôn bán sầm uất quanh hồ Hoàn Kiếm giữa lòng thủ đô.", "star"),
            leaf("Phở", "Món nước trứ danh Hà Nội: bánh phở, nước dùng trong, thịt bò hoặc gà.", "heart"),
            leaf("Tết Nguyên đán", "Ngày Tết cổ truyền đầu năm mới, rộn ràng nhất cả nước.", "people"),
          ]),
          province("Quảng Ninh", "Tỉnh miền đông bắc nổi tiếng với vịnh biển và núi Yên Tử.", [
            leaf("Vịnh Hạ Long", "Vịnh biển với hàng nghìn đảo đá vôi nhấp nhô giữa sóng nước.", "star"),
            leaf("Chả mực Hạ Long", "Chả mực giã tay dai giòn, đặc sản của vùng biển Hạ Long.", "heart"),
            leaf("Lễ hội Yên Tử", "Lễ hội mùa xuân lên non thiêng Yên Tử, nơi Phật hoàng Trần Nhân Tông.", "people"),
          ]),
        ],
      },
      {
        t: { en: "The Central Coast", vi: "Miền Trung" },
        d: {
          en: "The Central Coast: the former imperial capital Hue and the beach city Da Nang.",
          vi: "Miền Trung — cố đô Huế trầm mặc và thành phố biển Đà Nẵng sôi động.",
        },
        l: 1,
        col: "lavender",
        i: "flag",
        c: [
          province("Huế", "Cố đô xưa bên dòng sông Hương thơ mộng.", [
            leaf("Cố đô Huế", "Quần thể di tích triều Nguyễn: Đại Nội, lăng tẩm và chùa Thiên Mụ.", "star"),
            leaf("Bún bò Huế", "Bún nước dùng cay nồng với thịt bò, giò heo và sả ớt.", "heart"),
            leaf("Festival Huế", "Lễ hội văn hoá hai năm một lần với áo dài và nhạc cung đình.", "people"),
          ]),
          province("Đà Nẵng", "Thành phố biển miền Trung năng động bên dòng Hàn Giang.", [
            leaf("Biển Mỹ Khê và Ngũ Hành Sơn", "Bãi biển cát trắng dài với núi Ngũ Hành Sơn đá vôi.", "star"),
            leaf("Chả bò Đà Nẵng", "Chả bò dai thơm, dùng kèm bánh tráng cuốn thịt heo nổi tiếng.", "heart"),
            leaf("Lễ hội pháo hoa Đà Nẵng", "Cuộc thi pháo hoa quốc tế trên bầu trời sông Hàn.", "people"),
          ]),
        ],
      },
      {
        t: { en: "The South", vi: "Miền Nam" },
        d: {
          en: "The South: Ho Chi Minh City and the riverland of Can Tho in the Mekong Delta.",
          vi: "Miền Nam — TP. Hồ Chí Minh sầm uất và Cần Thơ sông nước miền Tây.",
        },
        l: 1,
        col: "blush",
        i: "flag",
        c: [
          province("TP. Hồ Chí Minh", "Thành phố lớn nhất nước, trung tâm kinh tế phương Nam.", [
            leaf("Chợ Bến Thành và Nhà thờ Đức Bà", "Chợ trung tâm và nhà thờ biểu tượng giữa Sài Gòn.", "star"),
            leaf("Cơm tấm", "Cơm tấm sườn nướng ăn kèm chả trứng, mỡ hành, nước mắm pha.", "heart"),
            leaf("Đường hoa Nguyễn Huệ", "Đường hoa Tết tại đại lộ đi bộ bên sông Sài Gòn.", "people"),
          ]),
          province("Cần Thơ", "Thủ phủ miền Tây trên dòng Hậu Giang và kênh rạch chằng chịt.", [
            leaf("Chợ nổi Cái Răng", "Chợ họp trên sông từ tờ mờ sáng với đủ loại trái cây miền Tây.", "star"),
            leaf("Lẩu mắm", "Nồi lẩu mắm đậm đà ăn cùng cá, tôm và rau đồng quê.", "heart"),
            leaf("Đờn ca tài tử", "Thể loại ca nhạc truyền thống Nam Bộ, được UNESCO ghi danh.", "people"),
          ]),
        ],
      },
    ],
  },
};

// Strict file validation (parseMindmapDetailed) requires every lang on every
// topic, while ADR 0103 §4 seeds en only on root + regions (display falls back
// to vi). Fill en from vi just for the parse, then strip it back off provinces
// and leaves so the seeded state matches the ADR exactly.
function filledForParse(n: TopicInput): TopicInput {
  const fill = (m?: Record<string, string>) => (m ? { en: m.en ?? m.vi, vi: m.vi ?? m.en, ...m } : undefined);
  return { ...n, t: fill(n.t) ?? n.t, d: fill(n.d), c: n.c?.map(filledForParse) };
}

export function sampleState(todayISO?: string | null): MapState {
  const state = parseMindmap({ ...SAMPLE_FILE, root: filledForParse(SAMPLE_FILE.root) });
  for (const n of state.nodes) {
    if (n.level >= 2) {
      delete n.text.en;
      delete n.def.en;
    }
  }
  // ADR 0103 §5: showcase Đánh dấu xong on two leaves and relative Hạn (computed at
  // first-open seed time, never a hard-coded date in SAMPLE_FILE) on three leaves.
  // No todayISO (SSR/prerender): skip Hạn instead of reading new Date() at render.
  const today = todayISO ?? null;
  const doneLeaves = new Set(["Phở", "Vịnh Hạ Long"]);
  const dueLeaves: Record<string, number> = {
    "Đường hoa Nguyễn Huệ": 7,
    "Lễ hội pháo hoa Đà Nẵng": 14,
    "Festival Huế": 21,
  };
  for (const n of state.nodes) {
    const name = n.text.vi ?? "";
    if (doneLeaves.has(name)) n.done = true;
    const extra = dueLeaves[name];
    if (extra !== undefined && today) n.due = addDueDays(today, extra);
  }
  return state;
}
