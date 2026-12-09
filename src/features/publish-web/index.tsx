"use client";

// Lazy package `feature-publish-web` (ADR 0044): thin host-facing wrapper
// around src/lib/publish-web.ts. The studio loads it by dynamic import()
// only when the user opens Publish; its palette command opens the panel.
// The builder itself is reachable precisely because this chunk is separate
// from the core bundle (ADR 0027).
import type { FeatureHandle, FeatureModule, FeaturePorts } from "../../lib/features/ports";
import { buildZip, buildPublishBatch, buildPublishedHtml, enabledWhen, PUBLISH_FORMAT_VERSION } from "../../lib/publish-web";

export { buildZip, buildPublishBatch, buildPublishedHtml, enabledWhen, PUBLISH_FORMAT_VERSION };

function create(ports: FeaturePorts): FeatureHandle {
  ports.ui.palette.register({
    id: "publish.open",
    label: { vi: "Xuất bản trang web tĩnh", en: "Publish static web page" },
    run: () => ports.ui.openPanel(),
  });
  return { runCommand(id) { if (id === "publish.open") ports.ui.openPanel(); }, dispose() {} };
}

const module_: FeatureModule = { create, Panel: () => null };
export default module_;
