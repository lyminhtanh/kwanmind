# 0105 — Choosing a template creates the Bản đồ immediately

Status: accepted

## Context

On mobile, tapping a template pill in Thư viện expanded an in-panel preview of the
template's topic tree. The preview filled the panel, could not be scrolled to its
end, and hid the canvas — the learner never reached the map they picked.

## Decision

A template pill (built-in Bản đồ khởi đầu and Mẫu của tôi alike) is the action:
tapping it creates a new Bản đồ from that mẫu, shows it on the canvas, and closes
Thư viện where it closes on select. No in-panel tree preview is rendered; the pill
keeps the mẫu name and topic count. This supersedes the preview step of ADR 0046 /
0091 for the built-in and user-template pickers.

## Consequences

Template bodies still load lazily on pick. The Thư viện drawer scrolls vertically
(`overflow-y: auto`, tree `min-height: 0`) so long content stays reachable on mobile.
Other create flows (New map, Folder, Open from cloud, Save as template) are unchanged.
