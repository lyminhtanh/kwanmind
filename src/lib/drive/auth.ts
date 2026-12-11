// Google Identity token popup + on-device token storage, adapted from
// Kwantalk (pimsleur-webapp `src/lib/drive/auth.ts`, token persist PR #57):
// the access token lives in localStorage on this device, is never checked
// for expiry up front, and the first 401 from Google drops it and raises
// the relogin-needed state. Scope is the narrow `drive.file` only.

const GIS_SCRIPT = "https://accounts.google.com/gsi/client";
const SCOPE = "openid email https://www.googleapis.com/auth/drive.file";

export class DriveReloginError extends Error {
  constructor() {
    super("Cần đăng nhập lại Google để đồng bộ Drive.");
    this.name = "DriveReloginError";
  }
}

type TokenResponse = { access_token?: string; expires_in?: number; error?: string };
type TokenClient = { requestAccessToken: (options: { prompt: string }) => void };
type GoogleIdentity = {
  accounts: {
    oauth2: {
      initTokenClient: (config: {
        client_id: string;
        scope: string;
        callback: (response: TokenResponse) => void;
        error_callback?: (error: unknown) => void;
      }) => TokenClient;
    };
  };
};

declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

let cached: { token: string; expiresAt: number } | null = null;
let cachedEmail = "";
let scriptPromise: Promise<GoogleIdentity> | null = null;

const TOKEN_STORAGE_KEY = "kwanmind.driveToken.v1";
const TOKEN_EXPIRY_BUFFER_MS = 60_000;

export type StoredDriveToken = { token: string; expiresAt: number; email: string };

export function parseStoredDriveToken(value: string | null): StoredDriveToken | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as { token?: unknown; expiresAt?: unknown; email?: unknown };
    if (typeof parsed.token !== "string" || !parsed.token) return null;
    return {
      token: parsed.token,
      expiresAt: typeof parsed.expiresAt === "number" ? parsed.expiresAt : 0,
      email: typeof parsed.email === "string" ? parsed.email : "",
    };
  } catch {
    return null;
  }
}

function readStoredToken(): StoredDriveToken | null {
  try {
    return parseStoredDriveToken(window.localStorage.getItem(TOKEN_STORAGE_KEY));
  } catch {
    return null;
  }
}

const RELOGIN_STORAGE_KEY = "kwanmind.driveRelogin.v1";

export function parseDriveReloginFlag(value: string | null): boolean {
  return value === "1";
}

function reloginFlagSet(): boolean {
  try {
    return parseDriveReloginFlag(window.localStorage.getItem(RELOGIN_STORAGE_KEY));
  } catch {
    return false;
  }
}

function setReloginFlag(): void {
  try {
    window.localStorage.setItem(RELOGIN_STORAGE_KEY, "1");
  } catch {
    // Ignore unavailable storage.
  }
}

function clearReloginFlag(): void {
  try {
    window.localStorage.removeItem(RELOGIN_STORAGE_KEY);
  } catch {
    // Ignore unavailable storage.
  }
}

function storeToken(): void {
  if (!cached) return;
  clearReloginFlag();
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify({ token: cached.token, expiresAt: cached.expiresAt, email: cachedEmail }));
  } catch {
    // Storage can be unavailable (private mode); the memory cache still works.
  }
}

function clearStoredToken(): void {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore unavailable storage.
  }
}

export function forgetDriveToken(): void {
  cached = null;
  clearStoredToken();
  setReloginFlag();
}

/** True when the last Google token was dropped by a 401 (relogin-needed). */
export function driveReloginNeeded(): boolean {
  return reloginFlagSet();
}

/** The account email of the signed-in token, memory first then stored. */
export function storedDriveEmail(): string {
  return cachedEmail || readStoredToken()?.email || "";
}

/** Whether a token is available without opening the sign-in popup. */
export function hasStoredDriveToken(): boolean {
  return cached !== null || readStoredToken() !== null;
}

export function googleClientId(): string {
  return process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? "";
}

export function isGoogleDriveConfigured(clientId: string = googleClientId()): boolean {
  return clientId.length > 0;
}

export function isDriveOriginSupported(hostname?: string): boolean {
  // No window during static prerender: safely unsupported (client calls
  // without an argument still resolve window.location.hostname).
  const host = hostname ?? (typeof window === "undefined" ? "" : window.location.hostname);
  // Registered origins only: Vercel production, the GitHub Pages mirror and
  // localhost for development. Preview origins are never registered.
  return (
    host === "kwanmind.vercel.app" ||
    host === "lyminhtanh.github.io" ||
    host === "localhost" ||
    host === "127.0.0.1"
  );
}

function loadGis(): Promise<GoogleIdentity> {
  if (window.google) return Promise.resolve(window.google);
  scriptPromise ??= new Promise<GoogleIdentity>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = GIS_SCRIPT;
    script.async = true;
    script.onload = () => {
      if (window.google) resolve(window.google);
      else reject(new DriveReloginError());
    };
    script.onerror = () => reject(new DriveReloginError());
    document.head.append(script);
  });
  return scriptPromise;
}

async function requestToken(interactive: boolean): Promise<string> {
  if (cached && cached.expiresAt > Date.now() + TOKEN_EXPIRY_BUFFER_MS) return cached.token;
  const stored = readStoredToken();
  if (stored) {
    cached = { token: stored.token, expiresAt: stored.expiresAt };
    if (stored.email) cachedEmail = stored.email;
    return stored.token;
  }
  const clientId = googleClientId();
  if (!clientId) throw new Error("Bản này chưa được cấu hình Google Drive.");
  if (!isDriveOriginSupported()) throw new Error("Đăng nhập Google chỉ chạy trên domain chính của Kwanmind.");
  if (!interactive && reloginFlagSet()) throw new DriveReloginError();
  const google = await loadGis();
  return new Promise<string>((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPE,
      callback: (response) => {
        if (response.error || !response.access_token) {
          clearStoredToken();
          setReloginFlag();
          reject(new DriveReloginError());
          return;
        }
        cached = { token: response.access_token, expiresAt: Date.now() + Number(response.expires_in || 3600) * 1000 };
        storeToken();
        resolve(response.access_token);
      },
      error_callback: () => {
        clearStoredToken();
        setReloginFlag();
        reject(new DriveReloginError());
      },
    });
    client.requestAccessToken({ prompt: interactive ? "consent" : "" });
  });
}

async function fetchEmail(token: string): Promise<string> {
  if (cachedEmail) return cachedEmail;
  try {
    const response = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) return "";
    const value = await response.json() as { email?: unknown };
    if (typeof value.email === "string") {
      cachedEmail = value.email;
      storeToken();
    }
  } catch (error) {
    console.error("Could not read the Google account email", error);
  }
  return cachedEmail;
}

export async function signInWithGoogle(): Promise<{ token: string; email: string }> {
  const token = await requestToken(true);
  return { token, email: await fetchEmail(token) };
}

export async function getDriveToken(): Promise<string> {
  return requestToken(false);
}

export function cachedDriveEmail(): string {
  return cachedEmail;
}

export async function disconnectGoogle(): Promise<void> {
  const token = cached?.token ?? readStoredToken()?.token;
  cached = null;
  cachedEmail = "";
  clearStoredToken();
  clearReloginFlag();
  scriptPromise = null;
  if (!token) return;
  try {
    await fetch("https://oauth2.googleapis.com/revoke", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token }),
    });
  } catch (error) {
    console.error("Could not revoke the Google token", error);
  }
}
