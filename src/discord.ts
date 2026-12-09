import { DISCORD_CLIENT_ID } from "./config";
import type { BibdleApi } from "./api/client";
import type { AuthResponse } from "./api/types";

const SCOPES = ["identify", "guilds.members.read"] as const;

export interface MomentSession {
  accessToken: string;
  platform: string;
  open: (mediaUrl: string) => Promise<unknown>;
}

let momentSession: MomentSession | null = null;

/** In-memory Discord session for the share-moment dialog. Not stored, and not a bot token. */
export function currentMomentShare(): MomentSession | null {
  return momentSession;
}

export function rememberMomentShare(session: MomentSession | null) {
  momentSession = session;
}

/** Discord shows a minimized Activity as a small tile. `pip` is that tile. */
export type LayoutMode = "full" | "pip";

type LayoutListener = (mode: LayoutMode) => void;

const layoutListeners = new Set<LayoutListener>();
let layoutMode: LayoutMode = "full";

function publishLayout(mode: LayoutMode) {
  if (mode === layoutMode) return;
  layoutMode = mode;
  for (const listener of layoutListeners) listener(mode);
}

/** Calls back with the current layout, and again each time Discord changes it. */
export function watchLayout(listener: LayoutListener): () => void {
  layoutListeners.add(listener);
  listener(layoutMode);
  return () => {
    layoutListeners.delete(listener);
  };
}

export type Surface = { kind: "discord" } | { kind: "preview" } | { kind: "practice" };

export function detectSurface(search = window.location.search): Surface {
  const params = new URLSearchParams(search);
  if (params.has("frame_id") || params.has("instance_id")) return { kind: "discord" };
  if (params.get("activity") === "1") return { kind: "preview" };
  return { kind: "practice" };
}

async function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** Embedded App SDK: authorize, exchange the code, then authenticate. */
export async function connectDiscord(api: BibdleApi, preview: boolean): Promise<AuthResponse> {
  const { DiscordSDK, DiscordSDKMock } = await import("@discord/embedded-app-sdk");
  const sdk = preview
    ? new DiscordSDKMock(DISCORD_CLIENT_ID, "guild-demo", "channel-demo", null)
    : new DiscordSDK(DISCORD_CLIENT_ID);
  await withTimeout(sdk.ready(), 12000, "Discord did not connect. Open Bibdle from the Apps launcher.");
  const { code } = await sdk.commands.authorize({
    client_id: DISCORD_CLIENT_ID,
    response_type: "code",
    state: "",
    prompt: "none",
    scope: [...SCOPES],
  });
  const auth = await api.exchange(code);
  await sdk.commands.authenticate({ access_token: auth.access_token });
  api.setSession({ token: auth.session_token, guildId: sdk.guildId, channelId: sdk.channelId });
  rememberMomentShare({
    accessToken: auth.access_token,
    platform: sdk.platform,
    open: (mediaUrl) => sdk.commands.openShareMomentDialog({ mediaUrl }),
  });
  try {
    // 0 is focused, 1 is picture in picture, 2 is the grid. Only the small tile needs its own layout.
    await sdk.subscribe("ACTIVITY_LAYOUT_MODE_UPDATE", (event: { layout_mode: number }) => {
      publishLayout(event.layout_mode === 1 ? "pip" : "full");
    });
  } catch {
    // Older clients do not send layout changes. The tiny-window check in the app covers them.
  }
  return auth;
}
