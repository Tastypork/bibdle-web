import { describe, expect, it } from "vitest";
import { classicTriviaLine, practiceOpening } from "../src/game/classic-prompt";

const ASK = "Name the character";

describe("classic prompt", () => {
  it("reads prompt.trivia when the prompt type is classic", () => {
    const line = classicTriviaLine({
      prompt: { type: "classic", text: ASK, trivia: "Keeps a paper satchel in this sample." },
    });
    expect(line).toBe("Keeps a paper satchel in this sample.");
    expect(line).not.toBe(ASK);
  });

  it("does not treat the fixed Name the character line as trivia when trivia is omitted", () => {
    const line = classicTriviaLine({
      prompt: { type: "classic", text: ASK },
    });
    expect(line).toBeUndefined();
  });

  it("keeps a top-level trivia line and name mask from the practice start response", () => {
    const opening = practiceOpening(
      {
        practice_id: "px-sample",
        prompt: { type: "classic", text: ASK, trivia: "Walks the sample mill." },
        max_guesses: 6,
        trivia: "Walks the sample mill.",
        name_letters: "W____",
      },
      "classic",
    );
    expect(opening.prompt).toEqual({ type: "classic", text: ASK, trivia: "Walks the sample mill." });
    expect(opening.trivia).toBe("Walks the sample mill.");
    expect(opening.name_letters).toBe("W____");
    expect(classicTriviaLine(opening)).toBe("Walks the sample mill.");
  });

  it("leaves trivia and the letter mask empty when the practice start omits them", () => {
    const opening = practiceOpening(
      {
        practice_id: "px-sample",
        prompt: { type: "classic", text: ASK },
        max_guesses: 6,
      },
      "classic",
    );
    expect(opening.trivia).toBeNull();
    expect(opening.name_letters).toBeNull();
    expect(classicTriviaLine(opening)).toBeUndefined();
  });
});
