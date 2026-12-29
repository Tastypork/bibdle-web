import { describe, expect, it } from "vitest";
import { project } from "../src/mock/engine";
import { leadingLetters } from "../src/mock/letters";
import { puzzleById } from "../src/mock/puzzles";

describe("mock feedback", () => {
  it("marks an era one step away as yellow and keeps the earlier or later arrow", () => {
    const puzzle = puzzleById("px-classic-01");
    if (!puzzle || puzzle.game !== "classic") throw new Error("missing practice classic");
    const view = project(puzzle, [{ guess_id: "fig-lorem-hart" }]);
    const traits = view.entries[0].feedback;
    if (traits.type !== "classic") throw new Error("expected classic feedback");
    expect(traits.traits.era.color).toBe("yellow");
    expect(traits.traits.era.arrow).toBe("down");
    expect(traits.traits.testament.color).toBe("gray");
    expect(traits.traits.people.color).toBe("yellow");
    expect(view.reveal).toBeUndefined();
  });

  it("reveals the answer only after the practice game ends", () => {
    const puzzle = puzzleById("px-classic-01");
    if (!puzzle || puzzle.game !== "classic") throw new Error("missing practice classic");
    const done = project(puzzle, [{ guess_id: "fig-ipsum-wren" }]);
    expect(done.status).toBe("finished");
    expect(done.box).toBe("green");
    expect(done.reveal?.answer).toBe("Ipsum Wren");
    expect(done.reveal?.character_id).toBe("fig-ipsum-wren");
    expect(done.reveal?.portrait_url).toBe("/api/practice/classic/portrait?practice_id=px-classic-01");
    expect(done.reveal?.portrait_url ?? "").not.toContain("/portraits/");
  });

  it("sends the first letter after guess 2 and the second after guess 5, never the length", () => {
    const puzzle = puzzleById("px-classic-01");
    if (!puzzle || puzzle.game !== "classic") throw new Error("missing practice classic");
    expect(leadingLetters("Eve", 3)).toBe("Ev");
    expect(leadingLetters("Ipsum Wren", 1)).toBe("I");
    const one = project(puzzle, [{ guess_id: "fig-lorem-hart" }]);
    expect(one.name_letters).toBeNull();
    expect(one.reveal).toBeUndefined();
    const three = project(puzzle, [
      { guess_id: "fig-lorem-hart" },
      { guess_id: "fig-dolor-vale" },
      { guess_id: "fig-sit-amet" },
    ]);
    expect(three.name_letters).toBe("I");
    const four = project(puzzle, [
      { guess_id: "fig-lorem-hart" },
      { guess_id: "fig-dolor-vale" },
      { guess_id: "fig-sit-amet" },
      { guess_id: "fig-nulla-blank" },
    ]);
    expect(four.name_letters).toBe("I");
    const solved = project(puzzle, [{ guess_id: "fig-ipsum-wren" }]);
    expect(solved.name_letters).toBeNull();
    expect(solved.reveal?.answer).toBe("Ipsum Wren");
  });

  it("unlocks quote hints as first letter, then book, then chapter", () => {
    const puzzle = puzzleById("px-quote-01");
    if (!puzzle || puzzle.game !== "quote") throw new Error("missing practice quote");
    const wrong = ["fig-ipsum-wren", "fig-dolor-vale", "fig-sit-amet", "fig-nulla-blank"];
    const after = (count: number) => project(puzzle, wrong.slice(0, count).map((guess_id) => ({ guess_id }))).hints_unlocked.map((hint) => hint.id);
    expect(after(1)).toEqual(["first_letter"]);
    expect(after(2)).toEqual(["first_letter"]);
    expect(after(3)).toEqual(["first_letter", "book"]);
    expect(after(4)).toEqual(["first_letter", "book", "chapter"]);
    expect(project(puzzle, [{ guess_id: "fig-lorem-hart" }]).hints_unlocked).toEqual([]);
  });

  it("shows one emoji, question placeholders, then the written hint", () => {
    const puzzle = puzzleById("px-emoji-01");
    if (!puzzle || puzzle.game !== "emoji") throw new Error("missing practice emoji");
    const start = project(puzzle, []);
    expect(start.prompt).toEqual({ type: "emoji", emoji: ["🍃"], hidden: 2 });
    const one = project(puzzle, [{ guess_id: "fig-dolor-vale" }]);
    expect(one.prompt).toMatchObject({ type: "emoji", emoji: ["🍃", "📜"], hidden: 1 });
    expect(one.hints_unlocked).toEqual([]);
    const hinted = project(puzzle, [
      { guess_id: "fig-dolor-vale" },
      { guess_id: "fig-ipsum-wren" },
      { guess_id: "fig-sit-amet" },
    ]);
    expect(hinted.prompt).toEqual({ type: "emoji", emoji: ["🍃", "📜", "🪶"] });
    expect(hinted.hints_unlocked.map((hint) => hint.id)).toEqual(["written"]);
    expect(hinted.reveal).toBeUndefined();
    expect(hinted.result).toBeUndefined();
    expect(project(puzzle, [{ guess_id: "fig-lorem-hart" }]).result).toBe("✓");
    expect(project(puzzle, [{ guess_id: "fig-lorem-hart" }]).box).toBe("green");
  });

  it("uses a white tile for a wrong section in the same Testament", () => {
    const puzzle = puzzleById("px-verse-01");
    if (!puzzle || puzzle.game !== "verse") throw new Error("missing practice verse");
    const view = project(puzzle, [{ guess_id: "romans" }]);
    const feedback = view.entries[0].feedback;
    if (feedback.type !== "verse") throw new Error("expected verse feedback");
    expect(feedback.color).toBe("white");
    expect(feedback.book).toBe("Romans");
    expect(feedback.arrow).toBe("up");
    const miss = project(puzzle, [{ guess_id: "genesis" }]);
    const wrong = miss.entries[0].feedback;
    if (wrong.type !== "verse") throw new Error("expected verse feedback");
    expect(wrong.color).toBe("gray");
  });
});
