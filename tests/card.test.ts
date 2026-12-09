import { describe, expect, it } from "vitest";
import { cardHasAnswer, layoutCard, type CardModel } from "../src/share/card";

const practice: CardModel = {
  kind: "practice",
  game: "classic",
  puzzleNumber: null,
  box: "yellow",
  result: "3/6",
  rows: [
    [
      { kind: "miss", label: "Lorem Hart" },
      { kind: "partial", label: "Lorem Hart" },
      { kind: "match", label: "Poet" },
      { kind: "partial", label: "Oakline" },
      { kind: "partial", arrow: "down", label: "United kingdom" },
      { kind: "match", label: "Female" },
    ],
  ],
};

describe("card rendering", () => {
  it("lays out a 1200 by 1200 card with tiles inside the grid and no answer text", () => {
    const card = layoutCard(practice);
    expect(card.width).toBe(1200);
    expect(card.height).toBe(1200);
    const texts = card.ops.filter((op) => op.kind === "text").map((op) => op.text);
    expect(texts).toContain("Practice");
    expect(texts?.join(" ")).toContain("3/6");
    expect(texts?.join(" ")).toContain("bibdle.jdoc.cc");
    expect(cardHasAnswer(card.ops, "Lorem Hart")).toBe(false);
    expect(cardHasAnswer(card.ops, "United kingdom")).toBe(false);
    const tiles = card.ops.filter((op) => op.art === "tile");
    expect(tiles).toHaveLength(6);
    for (const tile of tiles) {
      expect(tile.x).toBeGreaterThanOrEqual(130);
      expect(tile.y).toBeGreaterThanOrEqual(450);
      expect(tile.x + tile.w).toBeLessThanOrEqual(130 + 940);
      expect(tile.y + tile.h).toBeLessThanOrEqual(450 + 560);
    }
    expect(card.ops.some((op) => op.art === "frame")).toBe(true);
    expect(card.ops.some((op) => op.art === "arrow-down")).toBe(true);
  });

  it("draws the five day boxes and no prompt", () => {
    const card = layoutCard({
      kind: "day",
      game: "classic",
      puzzleNumber: 42,
      datePt: "2026-12-01",
      boxes: ["green", "yellow", "orange", "red", "gray"],
      result: "",
      rows: [],
      playerName: "Demo Shepherd",
    });
    expect(card.ops.filter((op) => op.art === "box")).toHaveLength(5);
    const labels = card.ops.filter((op) => op.kind === "text").map((op) => op.text);
    expect(labels).toContain("Scripture or Shakespeare");
    expect(labels?.join(" ")).not.toContain("S/S");
    expect(cardHasAnswer(card.ops, "secret answer")).toBe(false);
    expect(card.ops.some((op) => op.text?.includes("#42"))).toBe(true);
  });
});
