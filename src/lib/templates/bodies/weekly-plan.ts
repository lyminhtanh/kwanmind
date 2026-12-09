// Mẫu Bản đồ khởi đầu: weekly-plan (ADR 0046). Thân mẫu chỉ tải khi chọn qua dynamic import.
import type { TemplateBody } from "../templates";
const body: TemplateBody = {
  "version": 1,
  "root": {
    "title": {
      "vi": "Kế hoạch tuần",
      "en": "Weekly plan"
    },
    "children": [
      {
        "title": {
          "vi": "Mục tiêu tuần",
          "en": "Weekly goal"
        },
        "children": [
          {
            "title": {
              "vi": "Mục tiêu chính",
              "en": "Main goal"
            }
          },
          {
            "title": {
              "vi": "Dấu hiệu đạt được",
              "en": "How I'll know"
            }
          }
        ]
      },
      {
        "title": {
          "vi": "Thứ Hai",
          "en": "Monday"
        },
        "children": [
          {
            "title": {
              "vi": "Việc 1",
              "en": "Task 1"
            }
          },
          {
            "title": {
              "vi": "Việc 2",
              "en": "Task 2"
            }
          }
        ]
      },
      {
        "title": {
          "vi": "Thứ Ba",
          "en": "Tuesday"
        },
        "children": [
          {
            "title": {
              "vi": "Việc 1",
              "en": "Task 1"
            }
          }
        ]
      },
      {
        "title": {
          "vi": "Thứ Tư",
          "en": "Wednesday"
        },
        "children": [
          {
            "title": {
              "vi": "Việc 1",
              "en": "Task 1"
            }
          }
        ]
      },
      {
        "title": {
          "vi": "Thứ Năm",
          "en": "Thursday"
        },
        "children": [
          {
            "title": {
              "vi": "Việc 1",
              "en": "Task 1"
            }
          }
        ]
      },
      {
        "title": {
          "vi": "Thứ Sáu",
          "en": "Friday"
        },
        "children": [
          {
            "title": {
              "vi": "Việc 1",
              "en": "Task 1"
            }
          },
          {
            "title": {
              "vi": "Tổng kết tuần",
              "en": "Weekly review"
            }
          }
        ]
      },
      {
        "title": {
          "vi": "Ghi chú",
          "en": "Notes"
        },
        "children": [
          {
            "title": {
              "vi": "Cần nhớ",
              "en": "To remember"
            }
          }
        ]
      }
    ]
  }
};
export default body;
