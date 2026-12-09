// Mẫu Bản đồ khởi đầu: decision (ADR 0046). Thân mẫu chỉ tải khi chọn qua dynamic import.
import type { TemplateBody } from "../templates";
const body: TemplateBody = {
  "version": 1,
  "root": {
    "title": {
      "vi": "Quyết định",
      "en": "Decision"
    },
    "children": [
      {
        "title": {
          "vi": "Lựa chọn A",
          "en": "Option A"
        },
        "children": [
          {
            "title": {
              "vi": "Ưu điểm",
              "en": "Pros"
            }
          },
          {
            "title": {
              "vi": "Nhược điểm",
              "en": "Cons"
            }
          }
        ]
      },
      {
        "title": {
          "vi": "Lựa chọn B",
          "en": "Option B"
        },
        "children": [
          {
            "title": {
              "vi": "Ưu điểm",
              "en": "Pros"
            }
          },
          {
            "title": {
              "vi": "Nhược điểm",
              "en": "Cons"
            }
          }
        ]
      },
      {
        "title": {
          "vi": "Kết luận",
          "en": "Conclusion"
        },
        "children": [
          {
            "title": {
              "vi": "Tôi chọn…",
              "en": "I'll choose…"
            }
          },
          {
            "title": {
              "vi": "Bước tiếp theo",
              "en": "Next step"
            }
          }
        ]
      }
    ]
  }
};
export default body;
