import { describe, expect, it } from "vitest";
import { guessesLeftText } from "../src/game/remaining";
import { layoutCard, type CardModel } from "../src/share/card";
import { revealPieces } from "../src/ui/reveal";

const practice: CardModel = {
  kind: "practice",
  game: "classic",
  puzzleNumber: null,
  box: "yellow",
  result: "3/6",
  rows: [[{ kind: "match" }]],
  playerName: "Should not appear",
  avatarUrl: "https://cdn.discordapp.com/avatars/example.png",
  streak: 4,
};

describe("reveal frame and practice card", () => {
  it("keeps the guide out of the round frame", () => {
    const solve = revealPieces("solve");
    const miss = revealPieces("miss");
    expect(solve.frame.every((id) => !id.includes("guide"))).toBe(true);
    expect(solve.guide).toBe("E6.solve.guide-cheer");
    expect(miss.frame.every((id) => !id.includes("guide"))).toBe(true);
    expect(miss.guide).toBe("E6.miss.guide-sympathy");
  });

  it("does not draw an avatar or a streak on a practice card", () => {
    const card = layoutCard(practice);
    expect(card.ops.some((op) => op.art === "avatar" || op.art === "streak")).toBe(false);
    expect(card.ops.some((op) => op.text === "Should not appear")).toBe(false);
    const daily = layoutCard({ ...practice, kind: "game", puzzleNumber: 7 });
    expect(daily.ops.some((op) => op.art === "avatar")).toBe(true);
    // The streak rides on the avatar as a badge, with its number.
    const badge = daily.ops.find((op) => op.art === "streak");
    expect(badge?.text).toBe("4");
    const avatar = daily.ops.find((op) => op.art === "avatar");
    if (!badge || !avatar) throw new Error("missing avatar or badge");
    expect(badge.x).toBeGreaterThan(avatar.x);
    expect(badge.y).toBeGreaterThan(avatar.y);
    expect(layoutCard({ ...practice, kind: "game", puzzleNumber: 7, streak: 0 }).ops.some((op) => op.art === "streak")).toBe(false);
  });

  it("hides the guesses-left line after the game is finished", () => {
    expect(guessesLeftText("classic", "finished", 3, 6)).toBeNull();
    expect(guessesLeftText("classic", "in_progress", 3, 6)).toBe("3 guesses left");
    expect(guessesLeftText("verse", "finished", 5, 6)).toBeNull();
    expect(guessesLeftText("scripture-or-shakespeare", "in_progress", 1, 3)).toBe("Round 2 of 3");
  });
});
