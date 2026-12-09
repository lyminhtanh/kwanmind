// Mẫu Bản đồ khởi đầu: project (ADR 0046). Thân mẫu chỉ tải khi chọn qua dynamic import.
import type { TemplateBody } from "../templates";
const body: TemplateBody = {
  "version": 1,
  "root": {
    "title": {
      "vi": "Dự án",
      "en": "Project"
    },
    "children": [
      {
        "title": {
          "vi": "Mục tiêu",
          "en": "Goal"
        },
        "children": [
          {
            "title": {
              "vi": "Kết quả mong muốn",
              "en": "Desired outcome"
            }
          },
          {
            "title": {
              "vi": "Hạn chót",
              "en": "Deadline"
            }
          }
        ]
      },
      {
        "title": {
          "vi": "Các phần việc",
          "en": "Workstreams"
        },
        "children": [
          {
            "title": {
              "vi": "Phần việc 1",
              "en": "Workstream 1"
            }
          },
          {
            "title": {
              "vi": "Phần việc 2",
              "en": "Workstream 2"
            }
          },
          {
            "title": {
              "vi": "Phần việc 3",
              "en": "Workstream 3"
            }
          }
        ]
      },
      {
        "title": {
          "vi": "Lịch trình",
          "en": "Schedule"
        },
        "children": [
          {
            "title": {
              "vi": "Mốc 1",
              "en": "Milestone 1"
            }
          },
          {
            "title": {
              "vi": "Mốc 2",
              "en": "Milestone 2"
            }
          }
        ]
      },
      {
        "title": {
          "vi": "Rủi ro",
          "en": "Risks"
        },
        "children": [
          {
            "title": {
              "vi": "Rủi ro 1",
              "en": "Risk 1"
            }
          },
          {
            "title": {
              "vi": "Cách giảm thiểu",
              "en": "Mitigation"
            }
          }
        ]
      }
    ]
  }
};
export default body;
