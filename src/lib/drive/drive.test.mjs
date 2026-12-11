import assert from "node:assert/strict";
import { test } from "node:test";
import { isDriveOriginSupported, isGoogleDriveConfigured, parseDriveReloginFlag, parseStoredDriveToken } from "./auth.ts";
import { createDriveFolder, driveErrorMessage, ensureKwanmindDriveFolder, resetDriveFolderCache, uploadDriveFile } from "./drive.ts";

test("only the production, Pages and local origins may sign in with Google", () => {
  assert.equal(isGoogleDriveConfigured(""), false);
  assert.equal(isGoogleDriveConfigured("client-123"), true);
  assert.equal(isDriveOriginSupported("kwanmind.vercel.app"), true);
  assert.equal(isDriveOriginSupported("lyminhtanh.github.io"), true);
  assert.equal(isDriveOriginSupported("localhost"), true);
  assert.equal(isDriveOriginSupported("127.0.0.1"), true);
  assert.equal(isDriveOriginSupported("preview-abc.vercel.app"), false);
  assert.equal(isDriveOriginSupported("example.com"), false);
});

test("no-arg call without window (static prerender) is safely unsupported, not a crash", () => {
  const saved = globalThis.window;
  delete globalThis.window;
  try {
    assert.equal(isDriveOriginSupported(), false);
  } finally {
    if (saved !== undefined) globalThis.window = saved;
  }
});

test("stored drive token is reused with no expiry check; corrupt values give null", () => {
  const value = JSON.stringify({ token: "tok", expiresAt: 1, email: "a@b.c" });
  assert.deepEqual(parseStoredDriveToken(value), { token: "tok", expiresAt: 1, email: "a@b.c" });
  assert.deepEqual(parseStoredDriveToken(JSON.stringify({ token: "tok" })), { token: "tok", expiresAt: 0, email: "" });
  assert.equal(parseStoredDriveToken(null), null);
  assert.equal(parseStoredDriveToken("nope"), null);
  assert.equal(parseStoredDriveToken(JSON.stringify({ expiresAt: 1 })), null);
  assert.equal(parseStoredDriveToken(JSON.stringify({ token: "" })), null);
});

test("relogin flag is set only by the exact stored marker", () => {
  assert.equal(parseDriveReloginFlag("1"), true);
  assert.equal(parseDriveReloginFlag(null), false);
  assert.equal(parseDriveReloginFlag("0"), false);
  assert.equal(parseDriveReloginFlag("yes"), false);
});

test("drive errors name the Google reason when there is one", () => {
  const body = (reason, message) => JSON.stringify({ error: { message, errors: [{ reason }] } });
  assert.match(driveErrorMessage(403, body("accessNotConfigured", "Google Drive API has not been used")), /chưa được bật/);
  assert.match(driveErrorMessage(403, body("insufficientPermissions", "Request had insufficient authentication scopes")), /thiếu quyền Drive/);
  assert.match(driveErrorMessage(403, body("userRateLimitExceeded", "Rate exceeded")), /giới hạn tốc độ/);
  assert.match(driveErrorMessage(403, body("storageQuotaExceeded", "Quota exceeded")), /hết dung lượng/);
  assert.equal(driveErrorMessage(500, body("backendError", "Boom")), "Drive trả lỗi 500: Boom");
  assert.equal(driveErrorMessage(403, "not json"), "Drive trả lỗi 403.");
});

function installFakeWindow() {
  const store = new Map();
  const fakeWindow = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
  };
  globalThis.window = fakeWindow;
  return store;
}

function jsonResponse(status, data) {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: async () => data,
    text: async () => JSON.stringify(data),
    blob: async () => new Blob([JSON.stringify(data)]),
  };
}

test("the Kwanmind folder is reused when it already exists, created once otherwise", async () => {
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method ?? "GET" });
    if (String(url).includes("/files?")) return jsonResponse(200, { files: [{ id: "folder-1", name: "Kwanmind", mimeType: "application/vnd.google-apps.folder" }] });
    return jsonResponse(200, { id: "folder-new", name: "Kwanmind", mimeType: "application/vnd.google-apps.folder" });
  };
  resetDriveFolderCache();
  const folder = await ensureKwanmindDriveFolder("tok");
  assert.equal(folder.id, "folder-1");
  assert.equal(calls.filter((c) => c.method === "POST").length, 0);
  const again = await ensureKwanmindDriveFolder("tok");
  assert.equal(again.id, "folder-1");
  assert.equal(calls.length, 1);

  calls.length = 0;
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method ?? "GET", body: init.body });
    if (String(url).includes("/files?")) return jsonResponse(200, { files: [] });
    return jsonResponse(200, { id: "folder-new", name: "Kwanmind", mimeType: "application/vnd.google-apps.folder" });
  };
  resetDriveFolderCache();
  const created = await createDriveFolder("tok", "Kwanmind");
  assert.equal(created.id, "folder-new");
  assert.equal(calls.filter((c) => c.method === "POST").length, 1);
  assert.match(calls.find((c) => c.method === "POST").body, /"Kwanmind"/);
});

test("upload creates with multipart and patches media when the file exists", async () => {
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method ?? "GET" });
    return jsonResponse(200, { id: "file-9", name: "map.json", mimeType: "application/json" });
  };
  const content = new Blob(["{}"], { type: "application/json" });
  const created = await uploadDriveFile("tok", { folderId: "folder-1", name: "map.json", content, mimeType: "application/json" });
  assert.equal(created.id, "file-9");
  assert.match(calls[0].url, /uploadType=multipart/);
  assert.equal(calls[0].method, "POST");

  const updated = await uploadDriveFile("tok", { folderId: "folder-1", name: "map.json", content, mimeType: "application/json", existingId: "file-9" });
  assert.equal(updated.id, "file-9");
  assert.match(calls[1].url, /upload\/drive\/v3\/files\/file-9\?uploadType=media/);
  assert.equal(calls[1].method, "PATCH");
});

test("a 401 drops the stored token and raises relogin-needed", async () => {
  const store = installFakeWindow();
  store.set("kwanmind.driveToken.v1", JSON.stringify({ token: "old", expiresAt: 1, email: "a@b.c" }));
  globalThis.fetch = async () => jsonResponse(401, { error: { message: "Unauthorized" } });
  resetDriveFolderCache();
  await assert.rejects(ensureKwanmindDriveFolder("old"), (err) => err.name === "DriveReloginError");
  assert.equal(store.has("kwanmind.driveToken.v1"), false);
  assert.equal(store.get("kwanmind.driveRelogin.v1"), "1");
  delete globalThis.window;
});
