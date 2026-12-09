import { afterEach, describe, expect, it, vi } from "vitest";
import { layoutCard, type CardModel } from "../src/share/card";
import { avatarInitial, loadImage, paintCard } from "../src/share/paint";

const model: CardModel = {
  kind: "game",
  game: "classic",
  puzzleNumber: 12,
  datePt: "2026-12-01",
  box: "green",
  result: "1/6",
  rows: [],
  playerName: "demo shepherd",
  avatarUrl: "https://cdn.discordapp.com/avatars/1/missing.png",
  streak: 3,
};

type FakeImage = { crossOrigin: string | null; onload: (() => void) | null; onerror: (() => void) | null };

/** Stands in for the browser's Image. Avatar URLs fail, and every other source loads. */
function stubImages(): { made: Array<{ src: string; crossOrigin: string | null }> } {
  const made: Array<{ src: string; crossOrigin: string | null }> = [];
  class StubImage implements FakeImage {
    crossOrigin: string | null = null;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    set src(value: string) {
      made.push({ src: value, crossOrigin: this.crossOrigin });
      queueMicrotask(() => (value.includes("/avatars/") ? this.onerror?.() : this.onload?.()));
    }
  }
  vi.stubGlobal("Image", StubImage);
  return { made };
}

function fakeCanvas() {
  const calls: Array<{ name: string; args: unknown[] }> = [];
  const ctx = new Proxy(
    {},
    {
      get: (target: Record<string, unknown>, name: string) => {
        if (name === "measureText") return () => ({ width: 10 });
        if (name in target) return target[name];
        return (...args: unknown[]) => {
          calls.push({ name, args });
        };
      },
      set: (target: Record<string, unknown>, name: string, value: unknown) => {
        target[name] = value;
        return true;
      },
    },
  );
  const canvas = { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement;
  return { canvas, calls };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("card avatar", () => {
  it("picks the first letter or digit of a name", () => {
    expect(avatarInitial("demo shepherd")).toBe("D");
    expect(avatarInitial("  ~élan")).toBe("É");
    expect(avatarInitial("42nd")).toBe("4");
    expect(avatarInitial("")).toBe("?");
    expect(avatarInitial(null)).toBe("?");
  });

  it("keeps an avatar slot when there is a name and no picture", () => {
    const ops = layoutCard({ ...model, avatarUrl: null }).ops;
    const avatar = ops.find((op) => op.art === "avatar");
    expect(avatar?.text).toBe("demo shepherd");
    expect(layoutCard({ ...model, kind: "practice" }).ops.some((op) => op.art === "avatar")).toBe(false);
  });

  it("asks for every image with CORS and forgets a failed load", async () => {
    const { made } = stubImages();
    const url = "https://cdn.discordapp.com/avatars/1/gone.png";
    await expect(loadImage(url)).rejects.toThrow();
    await expect(loadImage(url)).rejects.toThrow();
    expect(made.filter((image) => image.src === url)).toHaveLength(2);
    expect(made.every((image) => image.crossOrigin === "anonymous")).toBe(true);
  });

  it("draws an initial when the avatar does not load, and still paints the rest of the card", async () => {
    stubImages();
    const { canvas, calls } = fakeCanvas();
    const ops = layoutCard(model).ops;
    await paintCard(canvas, ops, "D1.classic", model.avatarUrl);
    expect(canvas.width).toBe(1200);
    const texts = calls.filter((call) => call.name === "fillText").map((call) => call.args[0]);
    expect(texts).toContain("D");
    expect(texts).toContain("demo shepherd");
    // The frame, the result box, and the flame still draw. Only the avatar picture is replaced.
    expect(calls.filter((call) => call.name === "drawImage").length).toBeGreaterThanOrEqual(3);
  });

  it("paints a smaller canvas when asked to scale down", async () => {
    stubImages();
    const { canvas, calls } = fakeCanvas();
    await paintCard(canvas, layoutCard({ ...model, avatarUrl: null }).ops, "D1.classic", null, 0.5);
    expect(canvas.width).toBe(600);
    expect(canvas.height).toBe(600);
    expect(calls.find((call) => call.name === "setTransform")?.args.slice(0, 4)).toEqual([0.5, 0, 0, 0.5]);
  });
});
