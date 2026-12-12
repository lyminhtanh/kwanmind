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
    bodyVi: `Chọn một Chủ đề khi chưa mở ô sửa rồi nhấn Tab để thêm Chủ đề con, hoặc dùng nút + trong thanh công cụ nổi cạnh Chủ đề (trên màn hẹp, nút này nằm ở thanh dưới cùng/thanh ngữ cảnh). Nhấp đúp vào vùng trống trên Bản đồ cũng thêm Chủ đề con ngay tại đó. Nhấn Enter khi chưa mở ô sửa để thêm Chủ đề cùng cấp. Khi đang sửa: ${MAP_EDIT_HINT_VI}.`,
    bodyEn: `Select a topic when not in the editor and press Tab to add a child topic, or use the + button in the floating toolbar beside it (on narrow screens that button sits in the bottom dock/contextual bar). Double-clicking empty space on the Map also adds a child topic right there. Press Enter when not in the editor to add a sibling topic. While editing: ${MAP_EDIT_HINT_EN}.`,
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
    bodyVi: "Bản đồ tự động lưu trên máy này vào bộ lưu trình duyệt mỗi khi bạn sửa. Muốn giữ thêm một bản trên mây của chính bạn: mở panel File bản đồ (có các thẻ File / Mây / OPML / Chia sẻ / AI ngoài) từ nút Mây trên thanh trên cùng hoặc mục trong Xem thêm (⋯). Trên nhiều bản host tĩnh (ví dụ tên miền pages.dev) bạn không đăng nhập được Tài khoản Google ngay trong app — hãy chọn thư mục Google Drive trên máy này ở thẻ Mây (nút Chọn thư mục đồng bộ); mỗi Bản đồ trong Thư viện sẽ lưu một File bản đồ vào thư mục đó và tự đồng bộ khi bạn sửa. Ở các cách liên kết khác, bấm Lưu lên mây mới ghi file — file không tự đổi. Ngắt liên kết không phải xóa: xóa Bản đồ trong Thư viện đưa bản đồ vào Thùng rác 30 ngày (Khôi phục được), không chạm vào file trên mây. Bạn cũng có thể bấm Lưu vào Google Drive của tôi để app tạo một tệp trong Thư mục Kwanmind trên Drive của bạn rồi liên kết Bản đồ với tệp đó.",
    bodyEn: "Your map autosaves to this device's browser storage whenever you edit. To keep a copy in your own cloud: open the Map file panel (tabs File / Cloud / OPML / Share / External AI) from the Cloud button in the top bar or the entry in More (⋯). On many static hosts (for example a pages.dev address) you cannot sign in with a Google Account inside the app — choose the Google Drive folder on this device in the Cloud tab instead (Choose sync folder); each map in your Library then keeps one map file in that folder and syncs itself when you edit. With the other link types, the file only changes when you press Save to cloud. Unlinking is not deleting: deleting a map in the Library moves it to Trash for 30 days (restorable) and never touches the cloud file. You can also press Save to my Google Drive so the app creates a file in the Kwanmind folder on your Drive and links the map to it.",
  },
  {
    id: "open-library",
    titleVi: "Mở Thư viện",
    titleEn: "Open the Library",
    bodyVi: "Bấm nút Thư viện trên thanh trên cùng (trên màn hẹp ≤480px, nút này hiện kèm nhãn chữ trên thanh trên cùng; các mục phụ nằm trong ⋯ Xem thêm). Trong Thư viện bạn tạo Bản đồ mới, đổi tên, chuyển giữa các Bản đồ, gom Bản đồ vào Thư mục và xóa Bản đồ — xóa chỉ đưa vào Thùng rác 30 ngày, khôi phục được từ Thùng rác, rồi mới có Xóa hẳn. Chuyển Bản đồ không làm mất liên kết file mây riêng của từng Bản đồ.",
    bodyEn: "Press the Library button in the top bar (on narrow screens ≤480px it stays on the top bar with a text label; secondary entries live in the ⋯ More menu). In the Library you create maps, rename them, switch between them, group maps into Folders, and delete maps — delete only moves a map to Trash for 30 days, restorable from Trash, before any Delete forever. Switching maps never loses each map's own cloud file link.",
  },
  {
    id: "map-file",
    titleVi: "File bản đồ",
    titleEn: "Map file",
    bodyVi: "Mở ⋯ Xem thêm rồi chọn File bản đồ — panel có các thẻ File / Mây / OPML / Chia sẻ / AI ngoài. Thẻ File: nhập từ ô, xuất ra ô, sao chép, hoặc chọn file .json trên máy; nhập JSON (dán vào ô hoặc chọn file) luôn hỏi xác nhận trước khi thay Bản đồ hiện tại: chọn Thay thì bản cũ vẫn còn ở Lịch sử thay đổi (một lần Hoàn tác để quay lại), chọn Thêm như bản đồ mới thì giữ nguyên bản hiện tại trong Thư viện. Thẻ OPML: nhập OPML tạo một Bản đồ mới trong Thư viện (khác nhập JSON) và xuất OPML để trao đổi với app bản đồ khác. Thẻ Chia sẻ tạo liên kết chỉ-đọc hoặc trang chỉ-đọc tự chứa khi liên kết quá dài; thẻ AI ngoài dán đoạn mã AI ngoài trả về để xem trước rồi Lưu vào Thư viện. File bản đồ giữ mọi ngôn ngữ của Bản đồ. Xuất PNG và Xuất PDF cũng nằm trong cùng menu ⋯ này.",
    bodyEn: "Open ⋯ More and choose Map file — the panel has File / Cloud / OPML / Share / External AI tabs. File tab: type into the box, export into the box, copy, or pick a .json file from your device; JSON import (pasted into the box or picked as a file) always asks for confirmation before replacing the current map: choose Replace and the old map stays in Change history (one Undo brings it back); choose Add as a new map and the current map stays untouched in the Library. OPML tab: importing OPML creates a new map in the Library (unlike JSON it does not replace), and OPML export exchanges maps with other mind-map apps. Share tab creates a read-only link, or a self-contained read-only page when the link is too long; the External AI tab pastes back what an outside AI returned, previews it, then saves it to the Library. The map file holds every language of the map. Export PNG and Export PDF are in the same ⋯ menu.",
  },
  {
    id: "shortcuts",
    titleVi: "Phím tắt",
    titleEn: "Shortcuts",
    bodyVi: "Nhấn ? để mở Trợ giúp này. Thêm Chủ đề con: Tab (kể cả khi đang sửa) hoặc chạm đúp vùng trống. Thêm dòng cùng cấp: Enter. Sửa chữ: nhấp đúp hoặc F2; lưu chữ đã gõ: Ctrl/⌘+Enter hoặc bấm ra ngoài; Esc hủy chữ đang sửa và giữ chữ cũ. Tách Chủ đề tại con trỏ: Shift+Tab khi đang sửa. Hoàn tác/làm lại: Ctrl/⌘+Z (thêm Shift để làm lại). Dán Chủ đề: Ctrl/⌘+V dán cùng cấp, Ctrl/⌘+Shift+V dán làm con. Bảng lệnh: Ctrl/⌘+K. Trong Dàn ý, Enter thêm dòng cùng cấp còn Tab/Shift+Tab thụt/lùi cấp khi đang sửa.",
    bodyEn: "Press ? to open this help. Add a child topic: Tab (even while editing) or double-tap empty space. Add a sibling: Enter. Edit text: double-click or F2; keep the typed text with Ctrl/⌘+Enter or clicking away; Esc cancels the draft and keeps the previous text. Split the topic at the cursor: Shift+Tab while editing. Undo/redo: Ctrl/⌘+Z (add Shift to redo). Paste topic: Ctrl/⌘+V as sibling, Ctrl/⌘+Shift+V as child. Command palette: Ctrl/⌘+K. In the Outline, Enter adds a sibling row and Tab/Shift+Tab indent/outdent while editing.",
  },
  {
    id: "trash-restore",
    titleVi: "Thùng rác và khôi phục",
    titleEn: "Trash and restore",
    bodyVi: "Xóa một Bản đồ trong Thư viện chỉ đưa nó vào Thùng rác trên máy này 30 ngày — chưa mất hẳn. Trong Thùng rác bạn Khôi phục (về lại Thư viện, giữ thư mục và liên kết mây cũ) hoặc Xóa hẳn (bỏ vĩnh viễn entry, lịch sử trên máy và liên kết mây; file thật trên Google Drive không bao giờ bị app xóa). Hết 30 ngày bản trong Thùng rác tự bị loại như đã Xóa hẳn.",
    bodyEn: "Deleting a map in the Library only moves it to this device's Trash for 30 days — nothing is gone for good yet. In Trash you can Restore it (back to the Library with its folder and cloud link intact) or Delete forever (permanently removes the entry, on-device history and cloud link; the real file on Google Drive is never deleted by the app). After 30 days a trashed map is purged like Delete forever.",
  },
  {
    id: "opml",
    titleVi: "OPML",
    titleEn: "OPML",
    bodyVi: "Thẻ OPML trong panel File bản đồ trao đổi Bản đồ với các app bản đồ tư duy khác. Nhập OPML (tối đa 2 MB) tạo một Bản đồ MỚI trong Thư viện, không thay thế bản hiện tại; xuất OPML ghi cấu trúc cây ra file .opml. OPML không mang ảnh đính kèm hay file đính kèm (chỉ tham chiếu nếu có).",
    bodyEn: "The OPML tab in the Map file panel exchanges maps with other mind-map apps. Importing OPML (2 MB max) creates a NEW map in the Library — it never replaces the current one; exporting OPML writes the tree structure to a .opml file. OPML carries no attached images or files (only refs, if any).",
  },
  {
    id: "external-ai",
    titleVi: "AI ngoài",
    titleEn: "External AI",
    bodyVi: "Thẻ AI ngoài: chép câu lệnh (hoặc tải SKILL.md) dán vào ChatGPT/Claude/Gemini… kèm tài liệu, chép đoạn mã họ trả về dán lại vào ô, bấm Xem trước rồi mới Lưu vào Thư viện — bản đồ hiện tại không bị thay đổi. Riêng tư: app không gửi gì đi; nội dung bạn dán cho AI ngoài nằm trên máy chủ của nền tảng đó, Kwanmind không thấy và không giữ.",
    bodyEn: "External AI tab: copy the prompt (or download SKILL.md), paste it into ChatGPT/Claude/Gemini… with your document, copy back the code they return, paste it into the box, press Preview, then Save to Library — your current map is not changed. Privacy: the app sends nothing; what you paste to the outside AI lives on that platform's servers — Kwanmind neither sees nor keeps it.",
  },
  {
    id: "cloud-panel",
    titleVi: "Panel Mây và Google Drive",
    titleEn: "Cloud panel and Google Drive",
    bodyVi: "Nút Mây trên thanh trên cùng mở panel File bản đồ ở thẻ Mây (trên máy rộng là panel hai ngăn: danh sách liên kết bên trái, chi tiết bên phải). Trên nhiều bản host tĩnh (ví dụ tên miền pages.dev), đăng nhập Tài khoản Google trong app không dùng được — hãy bấm Chọn thư mục đồng bộ và trỏ tới thư mục Google Drive trên máy này (ví dụ thư mục Kwanmind trong Google Drive trên máy); File bản đồ của mỗi Bản đồ trong Thư viện sẽ nằm trong thư mục đó và tự đồng bộ khi bạn sửa, không cần Tài khoản Google trong app. Trình duyệt không chọn được thư mục thì tải File bản đồ xuống thư mục đó, hoặc tải lên để mở. Ở cách liên kết còn lại, Lưu lên mây chỉ ghi khi bạn bấm Lưu, và Lưu vào Google Drive của tôi tạo file trong Thư mục Kwanmind trên Drive của bạn; trạng thái Đang liên kết: tên file · Đã lưu lên mây hiện ngay trong thẻ. Nếu file trên mây đã đổi nơi khác, hộp thoại hỏi trước khi ghi đè — chưa xác nhận thì chưa ghi.",
    bodyEn: "The Cloud button in the top bar opens the Map file panel on the Cloud tab (on wide screens a split pane: link list left, details right). On many static hosts (for example a pages.dev address), signing in with a Google Account inside the app does not work — press Choose sync folder and point it at the Google Drive folder on this device (for example the Kwanmind folder in Google Drive on this device); each map in your Library then keeps its map file in that folder and syncs itself when you edit, with no Google Account sign-in in the app. If your browser cannot pick a folder, download the map file into that folder, or upload it to open. With the other types of link, Save to cloud writes only when you press Save, and Save to my Google Drive creates a file in the Kwanmind folder on your Drive; the status line Linked: file · Saved to cloud is always shown in the tab. If the cloud file changed elsewhere, a dialog asks before overwriting — nothing is written until you confirm.",
  },
  {
    id: "style-sheets",
    titleVi: "Bảng phong cách và màu nhánh",
    titleEn: "Style sheets and branch colours",
    bodyVi: "Màn Style Sheet có bốn mẫu tô màu theo Nhánh cấp 1 (Đậm theo nhánh, Viền đêm, Chỉ đường màu, Thép đá) với xem trước cây mẫu; Sửa tạo phong cách cá nhân từ một mẫu, lưu theo máy chứ không vào File bản đồ. Màu cổ theo nhánh độc lập với Nhãn màu (chấm phân loại có bộ lọc trong File) và với Bộ sưu tập phong cách (lớp màu nền canvas trong Hiển thị).",
    bodyEn: "The Style Sheet screen has four branch-colour presets (Bold by branch, Night edge, Colour path, Stone steel) with a miniature tree preview; Edit creates a personal style from a preset, stored on this device only — never in the map file. Branch colours are independent of colour tags (the filterable dots inside the file) and of the canvas style gallery (in Display).",
  },
  {
    id: "multiroot",
    titleVi: "Nhiều Chủ đề gốc",
    titleEn: "Multiple root topics",
    bodyVi: "Một Bản đồ có thể có nhiều Chủ đề gốc (parent = 0), mỗi gốc dẫn đầu một cây riêng — rừng nhiều gốc, không phải một cây duy nhất. Dấu Mầm chỉ hiện ở Chủ đề gốc đầu tiên. Kéo thả một Chủ đề lên vùng trống vẫn giữ quy tắc Đổi cha như cũ.",
    bodyEn: "A map may have several root topics (parent = 0), each heading its own tree — a multi-root forest, not one single tree. The Sprout mark appears only on the first root topic. Dragging a topic onto empty space keeps the usual re-parenting rules.",
  },
  {
    id: "branch-focus",
    titleVi: "Tập trung Nhánh và Học tập trung",
    titleEn: "Branch focus and study focus",
    bodyVi: "Tập trung Nhánh giữ một Nhánh rõ (gốc nhánh + mọi con cháu) còn các nhánh khác mờ đi — chỉ là trạng thái xem trong phiên, không lưu vào File bản đồ. Bấm F (ngoài lúc sửa chữ) hoặc Ctrl/⌘+. để bật/tắt trên Chủ đề đang chọn. Phân biệt với chọn (một Chủ đề để sửa) và Chế độ tập trung (ẩn khung giao diện).",
    bodyEn: "Branch focus keeps one branch clear (its root plus all descendants) while other branches dim — a session-only view state, never saved into the map file. Press F (while not editing) or Ctrl/⌘+. to toggle it on the selected topic. It differs from selecting (one topic to edit) and from focus mode (hiding the chrome).",
  },
  {
    id: "presentation",
    titleVi: "Chế độ trình bày",
    titleEn: "Presentation mode",
    bodyVi: "Chế độ trình bày là lượt đi chỉ-đọc trên một ảnh chụp đóng băng của Bản đồ: Tổng quan trước, rồi từng Chủ đề theo thứ tự đọc, kèm Định nghĩa của Chủ đề đó chỉ cho người trình bày. Nó không sửa Bản đồ và khôi phục đúng khung nhìn khi thoát. Thoát bằng Esc hoặc nút đóng.",
    bodyEn: "Presentation mode is a read-only walk over a frozen snapshot of the map: Overview first, then each topic in reading order, with that topic's definition shown only to the presenter. It never edits the map and restores the exact view on exit. Leave with Esc or the close button.",
  },
  {
    id: "outline-editing",
    titleVi: "Sửa trong Dàn ý",
    titleEn: "Edit in the Outline",
    bodyVi: "Dàn ý là Bản đồ đọc dạng danh sách lồng nhau và sửa được ngay tại chỗ: chạm/chọn một hàng (đồng bộ với canvas), chạm đúp/F2/chạm lần hai để sửa chữ, Enter thêm dòng cùng cấp, Tab/Shift+Tab thụt/lùi cấp, tay kéo ⋮⋮ đổi thứ tự. Trong tìm kiếm hoặc chế độ chỉ Việc chưa xong, chỉ sửa tên được — thêm/thụt/kéo bị tắt kèm thông báo ngay tại hàng.",
    bodyEn: "The Outline reads the map as a nested list and is editable inline: tap/click a row (syncs with the canvas), double-click/F2/second tap to edit, Enter adds a sibling row, Tab/Shift+Tab indent/outdent, and the ⋮⋮ grip reorders. In search or unfinished-only mode only renaming works — structural ops are disabled with a banner saying so on the row.",
  },
  {
    id: "history-cap",
    titleVi: "Lịch sử thay đổi và Hoàn tác",
    titleEn: "Change history and undo",
    bodyVi: "Lịch sử thay đổi trên máy này giữ tối đa 60 bước sửa (mỗi bước đúng bằng một Hoàn tác); sửa nhiều quá thì mốc cũ nhất rơi ra nên không nhảy ngược vô hạn được. Lịch sử không nằm trong File bản đồ và không đồng bộ mây. Nhảy tới một mốc cũ trong panel Lịch sử sẽ bỏ các mốc sau nó, nên hãy Hoàn tác/trở lại trước khi sửa tiếp nếu còn cần tương lai đó.",
    bodyEn: "On-device change history keeps at most 60 edit steps (one step = one Undo); older milestones fall off, so you cannot jump back forever. History is not inside the map file and never syncs to the cloud. Jumping to an old milestone in the History panel drops the later milestones, so undo/return first if you still need that future.",
  },
  {
    id: "share-publish",
    titleVi: "Chia sẻ và xuất bản",
    titleEn: "Share and publish",
    bodyVi: "Liên kết chỉ-đọc đặt Bản đồ trong URL (#map=…): ai có link đều đọc được, mở là chỉ xem, không hết hạn và không thu hồi được. Liên kết nén quá dài (tối đa 8000 ký tự) thì dùng Trang chia sẻ chỉ-đọc tự chứa (file .html không script, chỉ để xem) hoặc Trang xuất bản tĩnh tương tác đầy đủ để đăng lên host tĩnh. Chỉ chữ, Định nghĩa và Liên kết chéo đi theo link — Tiến độ và giọng đọc không đi.",
    bodyEn: "A read-only link puts the map in the URL (#map=…): anyone with the link can read it, opening is view-only, with no expiry and no way to revoke. When the compressed link is too long (8000 characters max), use the self-contained read-only share page (.html, no script, view only) or the fully interactive published page on any static host. Only text, definitions and cross-links travel in a link — progress and voice do not.",
  },
  {
    id: "templates",
    titleVi: "Bản đồ khởi đầu từ mẫu",
    titleEn: "Starter maps from templates",
    bodyVi: "Thư viện/Bản mẫu có các Bản đồ khởi đầu chọn sẵn: chọn một mẫu là tạo một Bản đồ thường mới từ mẫu đó, mẫu gốc không bị sửa tại chỗ. Áp dụng mẫu lên bản đồ đang mở sẽ thay nó, nên hãy lưu/xuất bản hiện tại trước nếu còn cần.",
    bodyEn: "The Library/sample gallery offers starter maps: picking one mints a fresh ordinary map from it — the template itself is never edited in place. Applying a template over the open map replaces it, so save or export the current map first if you still need it.",
  },
  {
    id: "read-aloud",
    titleVi: "Giọng đọc Chủ đề",
    titleEn: "Topic read-aloud",
    bodyVi: "Giọng đọc Chủ đề là package tùy chọn (tắt mặc định, bật trong ⋯ Xem thêm): giọng đọc của trình duyệt đọc cây con của Chủ đề đang chọn theo thứ tự đọc, từ nút loa trong Ngăn chi tiết. Đọc to có thể tạm dừng/tiếp tục (trên trình duyệt hỗ trợ — nút Tạm dừng chỉ hiện khi trình duyệt thật sự tạm dừng được, không thì vẫn dùng Dừng đọc) và chỉnh tốc độ 0.75x–1.5x lưu trên máy này; đổi tốc độ áp dụng từ câu tiếp theo. Không có chọn giọng/không lưu âm thanh; không có giọng tiếng Việt trên máy thì trình duyệt dùng giọng mặc định nó có.",
    bodyEn: "Topic read-aloud is an optional package (off by default, enable it in ⋯ More): your browser's system voice reads the selected topic's subtree in preorder, from the speaker button in the detail panel. Reading can be paused/resumed (on browsers that support it — the Pause button only shows when the browser can really pause, otherwise Stop remains) and the speed set to 0.75x–1.5x, saved on this device only; a speed change applies from the next sentence. There is no voice picker and no stored audio; without a Vietnamese voice on the device the browser uses whatever default voice it has.",
  },
  {
    id: "due-pomodoro",
    titleVi: "Hạn, nhắc hạn và Hẹn giờ tập trung",
    titleEn: "Due dates, reminders and focus timer",
    bodyVi: "Đặt Hạn cho một Việc trong Ngăn chi tiết (chọn nhanh Hôm nay/Ngày mai/+7 ngày/Cuối tuần hoặc lịch bên dưới); nhãn Quá hạn/Hôm nay kèm số ngày hiện ở Dàn ý. Nhắc hạn và Hẹn giờ tập trung là hai package tùy chọn trong mục Học và tập trung của Ngăn chi tiết — bật cái nào, panel của cái đó hiện, không mở nhầm panel khác. Hẹn giờ xong phiên không tự tích Việc.",
    bodyEn: "Set a Due date on a task in the detail panel (quick picks Today/Tomorrow/+7 days/Weekend or the calendar below); Overdue/Today labels with a day count show in the Outline. Due reminders and the focus timer are two optional packages under Study & Focus in the detail panel — enabling one opens that package's panel, never a different one. Finishing a focus session never ticks a task by itself.",
  },
  {
    id: "easy-read",
    titleVi: "Chế độ dễ đọc",
    titleEn: "Easy-read mode",
    bodyVi: "Chế độ dễ đọc (nút Dễ đọc trên thanh trên cùng, nhãn Bật ✓/Tắt) phóng to chữ và nút chạm và chỉ hiện một ngôn ngữ mỗi Chủ đề — ngôn ngữ thứ hai không bị xóa, chỉ tạm ẩn khỏi màn hình và hiện lại khi tắt Dễ đọc. Nhãn chữ dưới nút biểu tượng thì luôn hiện mặc định, không phải đặc quyền của Dễ đọc. Cỡ chữ 100–125% là cài đặt riêng, chỉnh độc lập với Dễ đọc. Nó chỉ đổi cách hiển thị, không đổi Bản đồ. Tắt/bật là một chạm ở thanh trên cùng hoặc ở hàng cùng tên trong Hiển thị.",
    bodyEn: "Easy-read mode (the Easy Read button in the top bar, labelled On ✓/Off) enlarges text and touch targets and shows only one language per topic — the second language is never deleted, just hidden from view and it comes back when you turn Easy Read off. Text labels under icon buttons are shown by default, not an Easy Read exclusive. Text size 100–125% is a separate setting, adjusted independently of Easy Read. It changes presentation only, never the map. Toggle it in one tap from the top bar or the same-labelled row in Display.",
  },
  {
    id: "lock-map",
    titleVi: "Khóa và mở khóa Bản đồ",
    titleEn: "Lock and unlock a map",
    bodyVi: "Đang khóa là trạng thái theo Bản đồ trên máy này: bấm nút Khóa sửa (nút ổ khóa trên thanh trên cùng) để khóa — khi đó chạm và phím không sửa, thêm hay xóa Chủ đề được, nhưng vẫn xem, cuộn, phóng to và chọn Chủ đề bình thường. Muốn sửa lại thì mở khóa: bấm nút ổ khóa một lần nữa — nhãn nút lúc này là Mở khóa — không cần mật khẩu hay xác nhận. Trạng thái Đang khóa chỉ nằm trên máy này, không đi vào File bản đồ và không đồng bộ lên mây.",
    bodyEn: "Locked (Đang khóa) is a per-map state on this device: press the Lock editing button (the lock button in the top bar) to lock — then touch and keys cannot edit, add or delete topics, but viewing, scrolling, zooming and selecting stay normal. To edit again, unlock: press the lock button once more — its label then reads Unlock editing — with no password or confirmation. The locked state lives only on this device; it never enters the map file and never syncs to the cloud.",
  },
  {
    id: "large-map-nav",
    titleVi: "Điều hướng bản đồ lớn",
    titleEn: "Navigating large maps",
    bodyVi: "Bản đồ nhiều nhánh: thu gọn nhánh, dùng Chi tiết tối đa (Gọn/Chi tiết/Đầy đủ ở thanh dưới) để ẩn Chủ đề sâu, Tập trung Nhánh để nhìn một nhánh, hoặc mở Dàn ý để nhảy theo danh sách. Vừa khung đưa toàn bộ về tầm nhìn; các cách này chỉ đổi khung nhìn, không xóa Chủ đề nào.",
    bodyEn: "For maps with many branches: collapse branches, use Maximum detail (Compact/Detailed/Full in the dock) to hide deeper topics, Branch focus to view one branch, or open the Outline to jump by list. Fit brings everything into view; all of these change only the view — no topic is deleted.",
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

// Query-only synonym expansion (EU vòng 6 luồng 2 điểm 1): users from
// Eagle/DEVONthink say tag/metadata/gán nhãn/lọc theo nhãn màu, but the
// passages say Nhãn màu/Biểu tượng/Hình dạng. Expanding the query (never
// the passage text) lets those familiar words find the right passage.
const SYNONYM_GROUPS: { triggers: string[]; terms: string[] }[] = [
  { triggers: ["tag", "tags", "metadata", "gan"], terms: ["nhan", "mau", "bieu", "tuong", "hinh", "dang", "colour", "tags"] },
  { triggers: ["nhan mau"], terms: ["nhan", "mau", "bieu", "tuong", "hinh", "dang", "colour", "tags"] },
];

/** Top-3 passages for a how-to question in the given UI language. */
export function searchGuide(query: string, lang: "vi" | "en"): GuideHit[] {
  const foldedQuery = fold(query).trim();
  const baseTerms = foldedQuery.split(/\s+/).filter(Boolean);
  if (!baseTerms.length) return [];
  const synonymTerms = new Set<string>();
  for (const group of SYNONYM_GROUPS) {
    const hit = group.triggers.some((t) => t.includes(" ") ? foldedQuery.includes(t) : baseTerms.includes(t));
    if (hit) for (const t of group.terms) synonymTerms.add(t);
  }
  const terms = [...new Set([...baseTerms, ...synonymTerms])];
  const scored = GUIDE_PASSAGES.map((p, index) => {
    const title = fold(lang === "vi" ? p.titleVi : p.titleEn);
    const body = fold(lang === "vi" ? p.bodyVi : p.bodyEn);
    const otherTitle = fold(lang === "vi" ? p.titleEn : p.titleVi);
    const otherBody = fold(lang === "vi" ? p.bodyEn : p.bodyVi);
    let score = 0;
    let primaryTerms = 0;
    let synonymTermsMatched = 0;
    let primaryMaxLen = 0;
    const titleTokens = new Set(title.split(/[^a-z0-9]+/).filter(Boolean));
    const titleHit = terms.some((t) => titleTokens.has(t));
    const hasTerm = (hay: string, term: string) =>
      term.length >= 2 && new RegExp(`(^|[^a-z0-9])${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`).test(hay);
    for (const term of terms) {
      if (hasTerm(title, term)) {
        score += 3;
        primaryTerms++;
        if (term === "nhan" || term === "mau" || term === "colour" || term === "tags") synonymTermsMatched++;
        primaryMaxLen = Math.max(primaryMaxLen, term.length);
      } else if (hasTerm(body, term)) {
        score += 1;
        primaryTerms++;
        if (term === "nhan" || term === "mau" || term === "colour" || term === "tags") synonymTermsMatched++;
        primaryMaxLen = Math.max(primaryMaxLen, term.length);
      }
      if (hasTerm(otherTitle, term) || hasTerm(otherBody, term)) score += 1;
    }
    if (synonymTermsMatched >= 2) score += synonymTermsMatched * 3;
    return { p, score, index, keep: titleHit || synonymTermsMatched >= 2 || (primaryTerms >= 2 && score >= 4) || (primaryTerms === 1 && score >= 3 && primaryMaxLen >= 4) };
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

/** Titles of the 3 closest passages for a no-match question (ADR 0074 rule 1). */
export function nearestGuideTitles(query: string, lang: "vi" | "en", n = 3): string[] {
  const terms = fold(query).trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return GUIDE_PASSAGES.slice(0, n).map((p) => (lang === "vi" ? p.titleVi : p.titleEn));
  return GUIDE_PASSAGES.map((p, index) => {
    const hay = fold(`${p.titleVi} ${p.titleEn} ${p.bodyVi} ${p.bodyEn}`);
    const score = terms.reduce((acc, t) => acc + (hay.includes(t) ? 1 : 0), 0);
    return { p, score, index };
  }).sort((a, b) => b.score - a.score || a.index - b.index).slice(0, n)
    .map((x) => (lang === "vi" ? x.p.titleVi : x.p.titleEn));
}
