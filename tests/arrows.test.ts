import { describe, expect, it } from "vitest";
import { project } from "../src/mock/engine";
import { puzzleById } from "../src/mock/puzzles";
import { buildShareText, directionCue, rowsFromEntries } from "../src/share/model";

describe("arrow direction", () => {
  it("uses up when the answer era is earlier and down when it is later", () => {
    const laterAnswer = puzzleById("px-classic-01");
    const earlierAnswer = puzzleById("px-classic-02");
    if (!laterAnswer || laterAnswer.game !== "classic" || !earlierAnswer || earlierAnswer.game !== "classic") {
      throw new Error("missing practice classic");
    }
    const later = project(laterAnswer, [{ guess_id: "fig-lorem-hart" }]);
    const earlier = project(earlierAnswer, [{ guess_id: "fig-lorem-hart" }]);
    const laterEra = later.entries[0].feedback;
    const earlierEra = earlier.entries[0].feedback;
    if (laterEra.type !== "classic" || earlierEra.type !== "classic") throw new Error("expected classic feedback");
    expect(laterEra.traits.era.arrow).toBe("down");
    expect(earlierEra.traits.era.arrow).toBe("up");
  });

  it("uses up when the answer book is earlier and down when it is later", () => {
    const puzzle = puzzleById("px-verse-01");
    if (!puzzle || puzzle.game !== "verse") throw new Error("missing practice verse");
    const later = project(puzzle, [{ guess_id: "genesis" }]);
    const earlier = project(puzzle, [{ guess_id: "romans" }]);
    const laterBook = later.entries[0].feedback;
    const earlierBook = earlier.entries[0].feedback;
    if (laterBook.type !== "verse" || earlierBook.type !== "verse") throw new Error("expected verse feedback");
    expect(laterBook.arrow).toBe("down");
    expect(earlierBook.arrow).toBe("up");
  });

  it("keeps tiles, spoken labels, and share text on the same earlier and later meaning", () => {
    expect(directionCue("up")).toEqual({
      spoken: "Answer is earlier.",
      emoji: "⬆️",
      asset: "C4.earlier",
    });
    expect(directionCue("down")).toEqual({
      spoken: "Answer is later.",
      emoji: "⬇️",
      asset: "C4.later",
    });
    const puzzle = puzzleById("px-classic-01");
    if (!puzzle || puzzle.game !== "classic") throw new Error("missing practice classic");
    const view = project(puzzle, [{ guess_id: "fig-lorem-hart" }]);
    const row = rowsFromEntries("classic", view.entries)[0];
    const era = row[4];
    expect(era.arrow).toBe("down");
    expect(directionCue(era.arrow!).spoken).toBe("Answer is later.");
    const text = buildShareText({
      practice: true,
      game: "classic",
      puzzleNumber: null,
      box: null,
      result: "1/6",
      rows: [row],
    });
    expect(text).toContain("⬇️");
    expect(text).not.toContain("⬆️");
  });
});
