import { describe, expect, it } from "vitest";
import { cardDescription, spokenResult, squareLabel } from "../src/share/model";

describe("spoken result labels", () => {
  it("names a miss, a solve, and a Scripture or Shakespeare score", () => {
    expect(spokenResult("classic", "X/6")).toBe("Classic: missed, X out of 6");
    expect(spokenResult("verse", "5/6")).toBe("Verse: solved in 5 of 6");
    expect(spokenResult("scripture-or-shakespeare", "3/3")).toBe("Scripture or Shakespeare: 3 of 3 correct");
    expect(spokenResult("scripture-or-shakespeare", "1/3")).toBe("Scripture or Shakespeare: 1 of 3 correct");
  });

  it("names a square from its box when the exact score is not on the page", () => {
    expect(squareLabel("quote", "green", 1)).toBe("Quote: solved in 1 of 6");
    expect(squareLabel("emoji", "green", 5)).toBe("Emoji: solved");
    expect(squareLabel("emoji", "red")).toBe("Emoji: missed");
    expect(spokenResult("emoji", "✓")).toBe("Emoji: solved");
    expect(spokenResult("emoji", "✗")).toBe("Emoji: missed");
    expect(spokenResult("emoji", "2/6")).toBe("Emoji: 2 of 6 guesses used");
    expect(squareLabel("classic", "red")).toBe("Classic: missed, X out of 6");
    expect(squareLabel("verse", null)).toBe("Verse: not played");
    expect(squareLabel("scripture-or-shakespeare", "green")).toBe("Scripture or Shakespeare: 3 of 3 correct");
    expect(squareLabel("scripture-or-shakespeare", "yellow")).toBe("Scripture or Shakespeare: 2 of 3 correct");
    expect(squareLabel("scripture-or-shakespeare", "red")).toBe("Scripture or Shakespeare: missed");
  });

  it("prefers an exact result and describes a day card as five squares", () => {
    expect(squareLabel("scripture-or-shakespeare", "red", 3, "1/3")).toBe("Scripture or Shakespeare: 1 of 3 correct");
    expect(
      cardDescription({
        kind: "practice",
        game: "classic",
        result: "4/6",
      }),
    ).toBe("Classic: solved in 4 of 6");
    expect(
      cardDescription({
        kind: "day",
        game: "classic",
        result: "",
        boxes: ["red", "yellow", "green", null, "green"],
        guesses: [6, 2, 1, undefined, undefined],
      }),
    ).toBe(
      [
        "Classic: missed, X out of 6",
        "Quote: solved in 2 of 6",
        "Emoji: solved",
        "Verse: not played",
        "Scripture or Shakespeare: 3 of 3 correct",
      ].join(". "),
    );
  });
});
