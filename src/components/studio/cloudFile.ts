import type { CloudHandleLike } from "@/lib/cloud-link";
import { pickerWindow } from "./storage";

/** L6/0097 slice 2 (cloudlink2): pure file-handle helpers extracted verbatim
 * from mindmap-studio.tsx. The stateful cloud handlers (saveToCloud,
 * openFromCloud, discover scan/import, cloudWriteError, withCloudSaving)
 * stay in the studio until PR #336's useCloudLink hook lands on main. */
export function cloudFileSupport(): boolean {
  if (typeof window === "undefined") return false;
  const w = pickerWindow();
  return typeof w.showOpenFilePicker === "function" && typeof w.showSaveFilePicker === "function";
}

export async function ensureWritePermission(handle: CloudHandleLike): Promise<boolean> {
  if (!handle.queryPermission && !handle.requestPermission) return true;
  try {
    const q = handle.queryPermission ? await handle.queryPermission({ mode: "readwrite" }) : "prompt";
    if (q === "granted") return true;
    if (q === "denied") return false;
    return handle.requestPermission ? (await handle.requestPermission({ mode: "readwrite" })) === "granted" : false;
  } catch {
    return false;
  }
}

export async function writeToHandle(handle: CloudHandleLike, content: string): Promise<void> {
  const w = await handle.createWritable();
  await w.write(content);
  await w.close();
}
