// ADR 0097 slice 18: blankState/mapTitle/libraryFromMap/sampleLibrary/
// SAMPLE_FILE/sampleState extracted verbatim from ./mindmap.ts.
import { getTopic } from "./tree.ts";
import { parseMindmap, type LibraryState, type MapState, type MindmapFile } from "./mindmap.ts";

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

export function sampleLibrary(id: string, updatedAt: number): LibraryState {
  return libraryFromMap(id, updatedAt, sampleState());
}

export const SAMPLE_FILE: MindmapFile = {
  title: { en: "Next Token Prediction", vi: "Dự đoán token kế tiếp" },
  source: "demo",
  langs: ["en", "vi"],
  root: {
    t: { en: "Next Token Prediction", vi: "Dự đoán token kế tiếp" },
    d: {
      en: "A language model reads text and predicts which token most likely comes next.",
      vi: "Mô hình ngôn ngữ đọc văn bản và dự đoán token nào có khả năng xuất hiện tiếp theo nhất.",
    },
    l: 1,
    c: [
      {
        t: { en: "Tokens", vi: "Token" },
        d: {
          en: "The small pieces of text the model reads, such as words or word parts.",
          vi: "Các mẩu văn bản nhỏ mà mô hình đọc, như từ hoặc một phần của từ.",
        },
        l: 1,
        c: [
          {
            t: { en: "Tokenizer", vi: "Bộ tách token (Tokenizer)" },
            d: { en: "The tool that splits raw text into tokens.", vi: "Công cụ chia văn bản thô thành các token." },
            l: 2,
          },
          {
            t: { en: "Vocabulary", vi: "Từ vựng (Vocabulary)" },
            d: { en: "The fixed list of tokens a model knows.", vi: "Danh sách token cố định mà mô hình biết." },
            l: 2,
            c: [{ t: { en: "Often tens of thousands of entries", vi: "Thường có hàng chục nghìn mục" }, l: 3 }],
          },
        ],
      },
      {
        t: { en: "Probabilities", vi: "Xác suất" },
        d: {
          en: "The model scores every token in the vocabulary as the possible next one.",
          vi: "Mô hình chấm điểm mọi token trong từ vựng như ứng viên kế tiếp.",
        },
        l: 1,
        c: [
          {
            t: { en: "Logits", vi: "Logit (Logits)" },
            d: {
              en: "Raw scores the model outputs before they become probabilities.",
              vi: "Điểm thô mô hình xuất ra trước khi thành xác suất.",
            },
            l: 2,
          },
          {
            t: { en: "Softmax", vi: "Softmax" },
            d: {
              en: "A function that turns logits into probabilities.",
              vi: "Hàm biến logit thành xác suất.",
            },
            l: 2,
            c: [{ t: { en: "Outputs sum to 1", vi: "Tổng đầu ra bằng 1" }, l: 3 }],
          },
        ],
      },
      {
        t: { en: "Sampling", vi: "Lấy mẫu (Sampling)" },
        d: {
          en: "Choosing one token from the probabilities.",
          vi: "Chọn một token từ các xác suất.",
        },
        l: 1,
        c: [
          {
            t: { en: "Greedy decoding", vi: "Giải mã tham lam (Greedy)" },
            d: { en: "Always pick the most likely token.", vi: "Luôn chọn token có khả năng cao nhất." },
            l: 2,
          },
          {
            t: { en: "Temperature", vi: "Nhiệt độ (Temperature)" },
            d: { en: "A setting that makes choices more or less random.", vi: "Thiết lập làm lựa chọn ngẫu nhiên hơn hoặc ít hơn." },
            l: 2,
            c: [{ t: { en: "Higher means more random", vi: "Càng cao càng ngẫu nhiên" }, l: 3 }],
          },
        ],
      },
      {
        t: { en: "Training", vi: "Huấn luyện (Training)" },
        d: {
          en: "Adjusting the model so its predictions match real text.",
          vi: "Điều chỉnh mô hình để dự đoán khớp với văn bản thật.",
        },
        l: 1,
        c: [
          {
            t: { en: "Loss function", vi: "Hàm mất mát (Loss)" },
            d: {
              en: "A number measuring how wrong the prediction was.",
              vi: "Con số đo mức sai của dự đoán.",
            },
            l: 2,
          },
        ],
      },
    ],
  },
};

export function sampleState(): MapState {
  return parseMindmap(SAMPLE_FILE);
}
