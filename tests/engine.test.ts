import { describe, expect, it } from "vitest";
import { project } from "../src/mock/engine";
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
