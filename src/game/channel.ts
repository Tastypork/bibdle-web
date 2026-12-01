/** Daily play in a server can post to the channel. A DM cannot. Practice never does. */
export type ChannelShare = "ready" | "dm" | "hidden";

export const CHANNEL_NOTE = "Sharing to a channel works in a server.";

export function channelShare(practice: boolean, guildId: string | undefined): ChannelShare {
  if (practice) return "hidden";
  return guildId ? "ready" : "dm";
}
