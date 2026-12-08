import { Platform } from "@discord/embedded-app-sdk";
import { describe, expect, it } from "vitest";
import { finishShare, isClientShare, SHARE_NOTE, uploadActivityAttachment } from "../src/game/client-share";

const card = new Blob(["png"], { type: "image/png" });

describe("share response", () => {
  it("treats a posted message as the server path", async () => {
    const copy = async () => "copied" as const;
    const open = async () => {
      throw new Error("dialog should not open");
    };
    const step = await finishShare({
      response: { message_id: "123" },
      moment: { upload: async () => "https://cdn.discordapp.com/attachments/card.png", open },
      copy,
    });
    expect(isClientShare({ message_id: "123" })).toBe(false);
    expect(step).toBe("server");
    expect(SHARE_NOTE.server).toBe("Shared.");
  });

  it("opens the share moment dialog when the server returns share client", async () => {
    const opened: string[] = [];
    const step = await finishShare({
      response: { share: "client" },
      moment: {
        upload: async () => "https://cdn.discordapp.com/attachments/card.png",
        open: async (mediaUrl) => {
          opened.push(mediaUrl);
        },
      },
      copy: async () => "copied",
    });
    expect(step).toBe("moment");
    expect(opened).toEqual(["https://cdn.discordapp.com/attachments/card.png"]);
    expect(SHARE_NOTE.moment).toBe("Choose where to send the card in Discord.");
  });

  it("copies on mobile without uploading or opening the dialog", async () => {
    let uploads = 0;
    let opened = 0;
    const step = await finishShare({
      response: { share: "client" },
      platform: Platform.MOBILE,
      moment: {
        upload: async () => {
          uploads += 1;
          return "https://cdn.discordapp.com/attachments/card.png";
        },
        open: async () => {
          opened += 1;
        },
      },
      copy: async () => "copied",
    });
    expect(Platform.MOBILE).toBe("mobile");
    expect(uploads).toBe(0);
    expect(opened).toBe(0);
    expect(step).toBe("clipboard");
  });

  it("copies the share text when Discord cannot open the dialog, and says so if the clipboard is blocked", async () => {
    let copied = "";
    const outside = await finishShare({
      response: { share: "client" },
      moment: null,
      copy: async () => {
        copied = "Bibdle #7\n🟩🟨🟧🟥⬛";
        return "copied";
      },
    });
    expect(outside).toBe("clipboard");
    expect(copied).toContain("🟩🟨🟧🟥⬛");

    const blocked = await finishShare({
      response: { share: "client" },
      moment: {
        upload: async () => {
          throw new Error("mobile");
        },
        open: async () => undefined,
      },
      copy: async () => "manual",
    });
    expect(blocked).toBe("manual");
    expect(SHARE_NOTE.manual).toContain("selected");
  });

  it("uploads the card with the player token and reads the CDN url", async () => {
    const calls: { url: string; authorization: string | null }[] = [];
    const fetchImpl: typeof fetch = async (input, init) => {
      calls.push({
        url: String(input),
        authorization: new Headers(init?.headers).get("Authorization"),
      });
      expect(init?.body).toBeInstanceOf(FormData);
      return new Response(JSON.stringify({ attachment: { url: "https://cdn.discordapp.com/ephemeral/card.png" } }), { status: 200 });
    };
    const mediaUrl = await uploadActivityAttachment("player-token", card, fetchImpl, "1577068495051558932");
    expect(mediaUrl).toBe("https://cdn.discordapp.com/ephemeral/card.png");
    expect(calls).toEqual([
      {
        url: "https://discord.com/api/v10/applications/1577068495051558932/attachment",
        authorization: "Bearer player-token",
      },
    ]);
  });
});
