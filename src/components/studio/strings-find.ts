// Per-feature string slice: Command palette / find-and-replace.
// VI/EN keys kept in step (AGENTS.md). Assembled in strings.ts; values must stay byte-identical to the pre-split dictionary.
export const findVi = {
    findCommand: "Tìm lệnh",
    palettePlaceholder: "Tìm lệnh hoặc Chủ đề… (Ctrl+K)",
    noCommands: "Không có lệnh hay Chủ đề nào khớp.",
    paletteTopic: "Chủ đề",
    paletteMoreResults: "Còn {n} kết quả nữa — gõ thêm để thu hẹp",
    frCommand: "Tìm và thay thế…",
    frOpen: "Tìm và thay thế…",
    frFind: "Tìm",
    frReplaceWith: "Thay bằng",
    frExact: "Chính xác từng chữ",
    frReplaceAll: "Thay tất cả",
    frCount: "{n} chỗ khớp trong {m} Chủ đề.",
    frPrev: "Trước",
    frNext: "Tiếp theo",
    frMatchOf: "Khớp {i}/{n}",
    frScope: "Thay trong toàn Bản đồ, gồm Chủ đề đang ẩn.",
    frReplaced: "Đã thay {n} chỗ trong {m} Chủ đề. Sai? Nhấn Hoàn tác (⌘Z).",
    frNoMatches: "Không tìm thấy chỗ nào khớp.",
    frSkipped: "Bỏ qua {k} Chủ đề (sẽ trống / đang sửa).",
    frConfirm: "Thay {n} chỗ trong {m} Chủ đề?",
} as const;

export const findEn = {
    findCommand: "Find command",
    palettePlaceholder: "Find a command or topic… (Ctrl+K)",
    noCommands: "No commands or topics match.",
    paletteTopic: "Topic",
    paletteMoreResults: "{n} more results — type more to narrow.",
    frCommand: "Find and replace…",
    frOpen: "Find and replace…",
    frFind: "Find",
    frReplaceWith: "Replace with",
    frExact: "Exact match",
    frReplaceAll: "Replace all",
    frCount: "{n} matches in {m} topics.",
    frPrev: "Previous",
    frNext: "Next",
    frMatchOf: "Match {i}/{n}",
    frScope: "Replaces across the whole Map, including hidden topics.",
    frReplaced: "Replaced {n} occurrences in {m} topics. Wrong? Press Undo (⌘Z).",
    frNoMatches: "No matches found.",
    frSkipped: "Skipped {k} topics (would be empty / being edited).",
    frConfirm: "Replace {n} occurrences in {m} topics?",
} as const;

export const find = { vi: findVi, en: findEn } as const;
