// Drive card flow for the current Bản đồ (PO-DR2-3), adapted from
// Kwantalk's `guide/flow/drive-flow.ts`: same step/service/persist shape,
// but the semantics are "link this Bản đồ to Drive", not "enable a
// machine-wide backend". Services are injected so tests can fake them.

export const DRIVE_STEPS = ["idle", "confirm", "working", "done", "failed"] as const;
export type DriveStep = (typeof DRIVE_STEPS)[number];

export type DriveState = {
  v: 1;
  step: DriveStep;
  linked: boolean;
  email: string;
  error: string;
};

export type DriveEvent =
  | { type: "OPEN" }
  | { type: "CONNECT" }
  | { type: "DISCONNECT" }
  | { type: "RETRY" }
  | { type: "CLOSE" };

export type DriveServices = {
  configured: () => boolean;
  originSupported: () => boolean;
  active: () => { linked: boolean; email: string };
  signIn: () => Promise<string>;
  /** Link (create the file if needed) and save the current Bản đồ. */
  link: () => Promise<void>;
  disconnect: () => Promise<void>;
};

export const INITIAL_DRIVE: DriveState = { v: 1, step: "idle", linked: false, email: "", error: "" };

/** Typing drive/google/đồng bộ drive in the guide box opens the card. */
export function matchDriveIntent(text: string): boolean {
  const folded = text.toLowerCase();
  return folded.includes("drive") || folded.includes("google") || folded.includes("đồng bộ drive");
}

async function connect(state: DriveState, services: DriveServices): Promise<DriveState> {
  if (!services.configured()) return { ...state, step: "failed", error: "Bản này chưa được cấu hình Google Drive." };
  if (!services.originSupported()) return { ...state, step: "failed", error: "Đăng nhập Google chỉ chạy trên domain chính của Kwanmind." };
  const working: DriveState = { ...state, step: "working", error: "" };
  try {
    const email = await services.signIn();
    await services.link();
    return { ...working, step: "done", linked: true, email: email || working.email };
  } catch (error) {
    console.error("Drive link flow failed", error);
    return { ...working, step: "failed", error: error instanceof Error ? error.message : "Không lưu được vào Drive." };
  }
}

async function disconnect(state: DriveState, services: DriveServices): Promise<DriveState> {
  const working: DriveState = { ...state, step: "working", error: "" };
  try {
    await services.disconnect();
    return { ...working, step: "confirm", linked: false, email: "" };
  } catch (error) {
    console.error("Drive disconnect failed", error);
    return { ...working, step: "failed", error: error instanceof Error ? error.message : "Không ngắt kết nối Google được." };
  }
}

export async function runDrive(state: DriveState, event: DriveEvent, services: DriveServices): Promise<DriveState> {
  switch (event.type) {
    case "OPEN":
      return { ...INITIAL_DRIVE, step: "confirm", ...services.active() };
    case "CONNECT":
      if (state.step !== "confirm" && state.step !== "failed") return state;
      return connect(state, services);
    case "DISCONNECT":
      if (state.step !== "confirm" && state.step !== "done") return state;
      return disconnect(state, services);
    case "RETRY":
      if (state.step !== "failed") return state;
      return { ...state, step: "confirm", error: "", ...services.active() };
    case "CLOSE":
      return INITIAL_DRIVE;
  }
}
