import { DISCORD_CLIENT_ID } from "../config";

/** `Platform.MOBILE` from `@discord/embedded-app-sdk`. Compared against `sdk.platform`. */
const MOBILE_PLATFORM = "mobile";

/**
 * Client share when POST /api/share returns `{ share: "client" }`.
 *
 * Chosen method: Embedded App SDK 2.5.0 `commands.openShareMomentDialog`.
 * It is already in this app's installed SDK (latest stable; 3.x is beta only).
 * `shareLink` also exists in 2.5.0, on desktop and mobile, but it shares an
 * Activity launch link plus a message. It does not send the result card.
 *
 * The moment dialog sends the card image. Discord requires `mediaUrl` to be a
 * Discord CDN URL. The Activity attachment route
 * `POST https://discord.com/api/v10/applications/{application.id}/attachment`
 * accepts the user's existing OAuth bearer token for any scope, so the current
 * scopes (`identify`, `guilds.members.read`) are enough. No bot token and no
 * extra scope.
 *
 * Limits, from Discord's User Actions guide and the SDK reference:
 * - Desktop and web Discord only. iOS and Android reject the command.
 * - The Activity must already be authenticated.
 * - The dialog lets the player pick a channel, a DM, or a group DM.
 * - The recipient sees the image as a message the player sends.
 * - The CDN URL is ephemeral.
 * - No Developer Portal change beyond the Activity already being enabled.
 *   The upload is the user's token, not a bot.
 *
 * If the upload or the dialog fails, the share text is copied. On
 * Platform.MOBILE the upload and dialog are skipped and the text is copied.
 * Outside Discord there is no SDK session, so Copy text uses that same path.
 * Docs: https://docs.discord.com/developers/activities/development-guides/user-actions
 * and https://docs.discord.com/developers/developer-tools/embedded-app-sdk
 */
export const SHARE_NOTE = {
  server: "Shared.",
  moment: "Choose where to send the card in Discord.",
  clipboard: "Share text copied.",
  manual: "Copy was blocked. The share text below is selected.",
} as const;

export type ShareStep = keyof typeof SHARE_NOTE;

/** A successful share the server did not hand back to the client. `{ message_id }` is that case today. */
export interface ShareResponse {
  share?: string;
  message_id?: string;
}

export function isClientShare(response: ShareResponse): boolean {
  return response.share === "client";
}

export async function copyShareText(text: string): Promise<"copied" | "manual"> {
  try {
    if (!navigator.clipboard?.writeText) return "manual";
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch {
    return "manual";
  }
}

export function selectShareText(node: HTMLElement | null) {
  if (!node) return;
  const range = document.createRange();
  range.selectNodeContents(node);
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
  node.focus();
}

export interface MomentBridge {
  upload: () => Promise<string>;
  open: (mediaUrl: string) => Promise<unknown>;
}

export async function finishShare(input: {
  response: ShareResponse;
  moment: MomentBridge | null;
  /** `sdk.platform`. Mobile skips the attachment upload and the moment dialog. */
  platform?: string | null;
  copy: () => Promise<"copied" | "manual">;
}): Promise<ShareStep> {
  if (!isClientShare(input.response)) return "server";
  if (input.moment && input.platform !== MOBILE_PLATFORM) {
    try {
      const mediaUrl = await input.moment.upload();
      await input.moment.open(mediaUrl);
      return "moment";
    } catch {
      // A blocked upload or a closed dialog lands here.
    }
  }
  return (await input.copy()) === "copied" ? "clipboard" : "manual";
}

/** Ephemeral Discord CDN URL for the result card. Uses the player's OAuth token, not a bot token. */
export async function uploadActivityAttachment(
  token: string,
  image: Blob,
  fetchImpl: typeof fetch = fetch,
  applicationId = DISCORD_CLIENT_ID,
): Promise<string> {
  const body = new FormData();
  body.append("file", image instanceof File ? image : new File([image], "bibdle.png", { type: "image/png" }));
  const response = await fetchImpl(`https://discord.com/api/v10/applications/${applicationId}/attachment`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body,
  });
  if (!response.ok) throw new Error("Discord did not accept the card.");
  const data = (await response.json()) as { url?: string; attachment?: { url?: string } };
  const mediaUrl = data.attachment?.url ?? data.url;
  if (!mediaUrl) throw new Error("Discord did not accept the card.");
  return mediaUrl;
}
