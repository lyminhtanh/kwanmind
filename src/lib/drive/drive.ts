// Google Drive REST v3 client for the per-Bản đồ Drive backend (PO-DR2):
// one visible `Kwanmind/` folder, one file per Bản đồ, multipart create or
// PATCH media update, 401 drops the stored token into relogin-needed.
// Adapted from Kwantalk's `src/lib/drive/drive.ts` minus its sync/audio
// revision machinery, which Kwanmind's one-blob-per-map model rejects.

import { DriveReloginError, forgetDriveToken } from "./auth.ts";

const API = "https://www.googleapis.com/drive/v3";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3";
const FOLDER_MIME = "application/vnd.google-apps.folder";
export const KWANMIND_DRIVE_FOLDER = "Kwanmind";

export type DriveFileInfo = { id: string; name: string; mimeType: string; size: number; modifiedTime: string; appProperties?: Record<string, string> };

export function driveErrorMessage(status: number, body: string): string {
  try {
    const parsed = JSON.parse(body) as { error?: { message?: unknown; errors?: Array<{ reason?: unknown }> } };
    const reason = typeof parsed.error?.errors?.[0]?.reason === "string" ? parsed.error.errors[0].reason : "";
    const message = typeof parsed.error?.message === "string" ? parsed.error.message : "";
    if (reason === "accessNotConfigured") return "Drive API chưa được bật trong project Google. Hãy bật Google Drive API rồi thử lại.";
    if (reason === "insufficientPermissions") return "Token Google thiếu quyền Drive. Hãy đăng nhập lại.";
    if (reason === "rateLimitExceeded" || reason === "userRateLimitExceeded") return "Google đang giới hạn tốc độ. Hãy đợi vài phút rồi thử lại.";
    if (reason === "storageQuotaExceeded") return "Drive đã hết dung lượng.";
    if (message) return `Drive trả lỗi ${status}: ${message}`;
  } catch {
    // Fall through to the plain status message.
  }
  return `Drive trả lỗi ${status}.`;
}

async function driveFetch(token: string, url: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, ...init.headers },
    signal: init.signal ?? AbortSignal.timeout(30_000),
  });
  if (response.status === 401) {
    forgetDriveToken();
    throw new DriveReloginError();
  }
  if (!response.ok) throw new Error(driveErrorMessage(response.status, await response.text().catch(() => "")));
  return response;
}

function parseFile(value: unknown): DriveFileInfo | null {
  if (!value || typeof value !== "object") return null;
  const item = value as { id?: unknown; name?: unknown; mimeType?: unknown; size?: unknown; modifiedTime?: unknown; appProperties?: unknown };
  if (typeof item.id !== "string" || typeof item.name !== "string") return null;
  return {
    id: item.id,
    name: item.name,
    mimeType: typeof item.mimeType === "string" ? item.mimeType : "",
    size: Number(item.size ?? 0),
    modifiedTime: typeof item.modifiedTime === "string" ? item.modifiedTime : "",
    appProperties: item.appProperties && typeof item.appProperties === "object" && !Array.isArray(item.appProperties)
      ? Object.fromEntries(Object.entries(item.appProperties as Record<string, unknown>).filter(([, v]) => typeof v === "string")) as Record<string, string>
      : undefined,
  };
}

const escapeQueryValue = (value: string) => value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");

export async function listDriveFiles(token: string, query: string): Promise<DriveFileInfo[]> {
  const files: DriveFileInfo[] = [];
  let pageToken = "";
  do {
    const params = new URLSearchParams({
      q: query,
      fields: "nextPageToken,files(id,name,mimeType,size,modifiedTime,appProperties)",
      pageSize: "1000",
      spaces: "drive",
    });
    if (pageToken) params.set("pageToken", pageToken);
    const page = await (await driveFetch(token, `${API}/files?${params}`)).json() as { files?: unknown; nextPageToken?: unknown };
    if (!Array.isArray(page.files)) throw new Error("Drive trả danh sách tệp không đúng dạng.");
    for (const item of page.files) {
      const file = parseFile(item);
      if (file) files.push(file);
    }
    pageToken = typeof page.nextPageToken === "string" ? page.nextPageToken : "";
  } while (pageToken);
  return files;
}

export async function findDriveFolder(token: string, name: string): Promise<DriveFileInfo | null> {
  const files = await listDriveFiles(token, `name = '${escapeQueryValue(name)}' and mimeType = '${FOLDER_MIME}' and trashed = false`);
  return files[0] ?? null;
}

export async function createDriveFolder(token: string, name: string): Promise<DriveFileInfo> {
  const created = parseFile(await (await driveFetch(token, `${API}/files`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, mimeType: FOLDER_MIME }),
  })).json());
  if (!created) throw new Error("Drive không tạo được thư mục Kwanmind.");
  return created;
}

let folderCache: { token: string; promise: Promise<DriveFileInfo> } | null = null;

export function resetDriveFolderCache(): void {
  folderCache = null;
}

/** Find or create the one visible `Kwanmind/` folder, cached per token. */
export function ensureKwanmindDriveFolder(token: string): Promise<DriveFileInfo> {
  if (folderCache?.token !== token) {
    folderCache = {
      token,
      promise: (async () => {
        return (await findDriveFolder(token, KWANMIND_DRIVE_FOLDER)) ?? (await createDriveFolder(token, KWANMIND_DRIVE_FOLDER));
      })(),
    };
  }
  return folderCache.promise;
}

export async function uploadDriveFile(
  token: string,
  input: { folderId: string; name: string; content: Blob; mimeType: string; existingId?: string; appProperties?: Record<string, string> },
): Promise<DriveFileInfo> {
  if (input.existingId) {
    const updated = parseFile(await (await driveFetch(token, `${UPLOAD}/files/${input.existingId}?uploadType=media`, {
      method: "PATCH",
      headers: { "Content-Type": input.mimeType },
      body: input.content,
      signal: AbortSignal.timeout(120_000),
    })).json());
    if (!updated) throw new Error("Drive không cập nhật được tệp bản đồ.");
    if (input.appProperties) {
      // Media PATCH cannot carry metadata; set appProperties (ADR 0090 Dec.2)
      // in a follow-up metadata PATCH. Best-effort: the -{id8} file name
      // remains the fallback identity for older files.
      try {
        await driveFetch(token, `${API}/files/${input.existingId}`, {
          method: "PATCH", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ appProperties: input.appProperties }),
        });
      } catch { /* fallback id8 identity still applies */ }
    }
    return updated;
  }
  const boundary = `kwanmind-${crypto.randomUUID()}`;
  const metadata = JSON.stringify({ name: input.name, parents: [input.folderId], mimeType: input.mimeType, ...(input.appProperties ? { appProperties: input.appProperties } : {}) });
  const body = new Blob([
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n--${boundary}\r\nContent-Type: ${input.mimeType}\r\n\r\n`,
    input.content,
    `\r\n--${boundary}--\r\n`,
  ], { type: `multipart/related; boundary=${boundary}` });
  const created = parseFile(await (await driveFetch(token, `${UPLOAD}/files?uploadType=multipart`, {
    method: "POST",
    headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
    body,
    signal: AbortSignal.timeout(120_000),
  })).json());
  if (!created) throw new Error("Drive không tải được tệp bản đồ.");
  return created;
}

export async function downloadDriveFileText(token: string, fileId: string): Promise<string> {
  const blob = await (await driveFetch(token, `${API}/files/${fileId}?alt=media`, { signal: AbortSignal.timeout(120_000) })).blob();
  return blob.text();
}
