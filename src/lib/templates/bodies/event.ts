// Mẫu Bản đồ khởi đầu: event (ADR 0046). Thân mẫu chỉ tải khi chọn qua dynamic import.
import type { TemplateBody } from "../templates";
const body: TemplateBody = {
  "version": 1,
  "root": {
    "title": {
      "vi": "Sự kiện",
      "en": "Event"
    },
    "children": [
      {
        "title": {
          "vi": "Trước sự kiện",
          "en": "Before"
        },
        "children": [
          {
            "title": {
              "vi": "Chuẩn bị",
              "en": "Prepare"
            }
          },
          {
            "title": {
              "vi": "Mời người tham gia",
              "en": "Invite people"
            }
          }
        ]
      },
      {
        "title": {
          "vi": "Ngày diễn ra",
          "en": "On the day"
        },
        "children": [
          {
            "title": {
              "vi": "Đón tiếp",
              "en": "Welcome"
            }
          },
          {
            "title": {
              "vi": "Chương trình",
              "en": "Programme"
            }
          }
        ]
      },
      {
        "title": {
          "vi": "Sau sự kiện",
          "en": "After"
        },
        "children": [
          {
            "title": {
              "vi": "Dọn dẹp",
              "en": "Tidy up"
            }
          },
          {
            "title": {
              "vi": "Tổng kết",
              "en": "Wrap up"
            }
          }
        ]
      },
      {
        "title": {
          "vi": "Ngân sách",
          "en": "Budget"
        },
        "children": [
          {
            "title": {
              "vi": "Chi phí dự kiến",
              "en": "Estimated costs"
            }
          }
        ]
      }
    ]
  }
};
export default body;
