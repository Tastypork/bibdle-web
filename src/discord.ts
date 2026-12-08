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
  return auth;
}
