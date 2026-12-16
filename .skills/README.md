# Skills được vendor kèm repo Kwanmind

Bản copy trong `.skills/` để skills đi theo repo tới bất kỳ máy nào: clone repo là có sẵn bộ skill đã dùng cho Kwanmind, không phải nhớ cài lại từng cái từ máy gốc. Ngày lập danh sách: **2026-12-16**.

> Đây là **snapshot** — bản gốc ở `~/.kiro/crew/skills/` hoặc `~/.agents/skills/` trên máy nguồn mới là source of truth. Muốn cập nhật: copy lại từ bản gốc đè lên đây rồi commit. Không sửa thân skill trong bản vendor (trừ ghi chú đường dẫn trong file README này).

## Danh sách skill

| Skill (`/.skills/…`) | Nguồn gốc | Khi nào dùng trong Kwanmind |
|---|---|---|
| `orchestrator-pool` | `~/.kiro/crew/skills/orchestrator-pool` | Điều phối nhiều subagent song song, mỗi việc một worktree, giữ pool tối thiểu |
| `screenshot-audit-pool` | `~/.kiro/crew/skills/screenshot-audit-pool` | Audit UI/UX bằng screenshot chia theo khía cạnh (desktop/mobile/node panel…) |
| `po-agent-loop-adr` | `~/.kiro/crew/skills/auto/po-agent-loop-adr` | Vòng PO/grill → quyết định ghi ADR → implement → PR đã verify |
| `wireframe` | `~/.kiro/crew/skills/wireframe` | Vẽ mockup bố cục màn hình trước khi code thay đổi UI |
| `frontend-design-workflow` | `~/.kiro/crew/skills/frontend-design-workflow` | Workflow thiết kế frontend: mockup → design system → verify bằng screenshot |
| `babysit` | `~/.kiro/crew/skills/kirocrew-dev/babysit` | Canh PR/CI/deploy tới khi có kết quả (monitor, poll ngắn, merge khi xanh) |
| `grill-with-docs` | `~/.agents/skills/grill-with-docs` | Phỏng vấn làm rõ kế hoạch, đồng thời tạo ADR/glossary tại chỗ |
| `grilling` | `~/.agents/skills/grilling` | Grill quyết định/kế hoạch tới khi hết câu hỏi mở |
| `domain-modeling` | `~/.agents/skills/domain-modeling` | Chuẩn hóa thuật ngữ (GLOSSARY.md) và ghi ADR |
| `to-spec` | `~/.agents/skills/to-spec` | Tổng hợp hội thoại thành spec đăng lên issue tracker |
| `implement` | `~/.agents/skills/implement` | Triển khai công việc theo spec/ticket đã có |
| `tdd` | `~/.agents/skills/tdd` | Phát triển test-first (red-green-refactor), gồm test cho pure map rules trong `src/lib/mindmap.test.mjs` |
| `collect-skills-into-projects` | `~/.kiro/crew/skills/collect-skills-into-projects` | Gom kỹ năng đã dùng vào dự án để mang sang máy khác (quy trình vendor chính skill này) |

## Cài đặt trên máy mới

Từ thư mục gốc của repo đã clone:

```bash
# Kiro Crew skills
cp -r .skills/orchestrator-pool       ~/.kiro/crew/skills/
cp -r .skills/screenshot-audit-pool   ~/.kiro/crew/skills/
cp -r .skills/po-agent-loop-adr       ~/.kiro/crew/skills/
cp -r .skills/wireframe               ~/.kiro/crew/skills/
cp -r .skills/frontend-design-workflow ~/.kiro/crew/skills/
cp -r .skills/babysit                 ~/.kiro/crew/skills/
cp -r .skills/collect-skills-into-projects ~/.kiro/crew/skills/

# ~/.agents/skills
cp -r .skills/grill-with-docs         ~/.agents/skills/
cp -r .skills/grilling                ~/.agents/skills/
cp -r .skills/domain-modeling         ~/.agents/skills/
cp -r .skills/to-spec                 ~/.agents/skills/
cp -r .skills/implement               ~/.agents/skills/
cp -r .skills/tdd                     ~/.agents/skills/
```

Giữ nguyên tên thư mục như trên (một số skill tham chiếu lẫn nhau theo tên). Sau khi copy xong thì **khởi động lại agent runtime** (khởi động lại Kiro Crew / phiên agent) để runtime nạp lại danh sách skill.

## Ghi chú đường dẫn tuyệt đối

Một số skill gốc có nhắc đường dẫn tuyệt đối theo máy nguồn (ví dụ `~/.kiro/crew/skills/…`, `~/.agents/skills/…`, hoặc đường dẫn home cụ thể trong ví dụ/lệnh chạy dev server) bên trong thân `SKILL.md` và script đi kèm. Các tham chiếu đó được **giữ nguyên** trong bản vendor — hãy thay bằng đường dẫn tương ứng trên máy mới khi chạy. Không sửa thân skill chỉ vì việc vendor này.

## Kiểm tra trước khi commit bản vendor

- Mỗi thư mục skill phải có `SKILL.md`.
- Không copy `node_modules/`, `.git/`, `__pycache__/`.
- Quét secrets (AKIA…, `ghp_…`, khóa riêng) trong file đã copy; loại file vi phạm nếu có.
