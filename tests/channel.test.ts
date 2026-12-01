import { describe, expect, it } from "vitest";
import { CHANNEL_NOTE, channelShare } from "../src/game/channel";

describe("channel share", () => {
  it("offers share only in a server, and explains a DM", () => {
    expect(channelShare(false, "guild-demo")).toBe("ready");
    expect(channelShare(false, undefined)).toBe("dm");
    expect(channelShare(true, "guild-demo")).toBe("hidden");
    expect(CHANNEL_NOTE).toBe("Sharing to a channel works in a server.");
  });
});
