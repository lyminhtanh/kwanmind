// Mẫu Bản đồ khởi đầu: checklist (ADR 0046). Thân mẫu chỉ tải khi chọn qua dynamic import.
import type { TemplateBody } from "../templates";
const body: TemplateBody = {
  "version": 1,
  "root": {
    "title": {
      "vi": "Danh sách việc",
      "en": "Checklist"
    },
    "children": [
      {
        "title": {
          "vi": "Việc chính 1",
          "en": "Main task 1"
        },
        "children": [
          {
            "title": {
              "vi": "Bước 1",
              "en": "Step 1"
            }
          },
          {
            "title": {
              "vi": "Bước 2",
              "en": "Step 2"
            }
          },
          {
            "title": {
              "vi": "Xong",
              "en": "Done"
            }
          }
        ]
      },
      {
        "title": {
          "vi": "Việc chính 2",
          "en": "Main task 2"
        },
        "children": [
          {
            "title": {
              "vi": "Bước 1",
              "en": "Step 1"
            }
          },
          {
            "title": {
              "vi": "Bước 2",
              "en": "Step 2"
            }
          }
        ]
      },
      {
        "title": {
          "vi": "Việc chính 3",
          "en": "Main task 3"
        },
        "children": [
          {
            "title": {
              "vi": "Bước 1",
              "en": "Step 1"
            }
          }
        ]
      }
    ]
  }
};
export default body;
