// Mẫu Bản đồ khởi đầu: learn-topic (ADR 0046). Thân mẫu chỉ tải khi chọn qua dynamic import.
import type { TemplateBody } from "../templates";
const body: TemplateBody = {
  "version": 1,
  "root": {
    "title": {
      "vi": "Học một chủ đề",
      "en": "Learn a topic"
    },
    "children": [
      {
        "title": {
          "vi": "Khái niệm chính",
          "en": "Key concept"
        },
        "children": [
          {
            "title": {
              "vi": "Định nghĩa",
              "en": "Definition"
            }
          },
          {
            "title": {
              "vi": "Ví dụ",
              "en": "Example"
            }
          }
        ]
      },
      {
        "title": {
          "vi": "Thuật ngữ",
          "en": "Terms"
        },
        "children": [
          {
            "title": {
              "vi": "Thuật ngữ 1",
              "en": "Term 1"
            }
          },
          {
            "title": {
              "vi": "Thuật ngữ 2",
              "en": "Term 2"
            }
          }
        ]
      },
      {
        "title": {
          "vi": "Câu hỏi",
          "en": "Questions"
        },
        "children": [
          {
            "title": {
              "vi": "Tôi chưa hiểu…",
              "en": "I don't get…"
            }
          },
          {
            "title": {
              "vi": "Tôi muốn kiểm tra…",
              "en": "I want to check…"
            }
          }
        ]
      },
      {
        "title": {
          "vi": "Liên hệ",
          "en": "Connections"
        },
        "children": [
          {
            "title": {
              "vi": "Chủ đề liên quan",
              "en": "Related topic"
            }
          }
        ]
      }
    ]
  }
};
export default body;
