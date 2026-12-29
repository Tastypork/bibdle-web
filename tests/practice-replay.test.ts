import { describe, expect, it } from "vitest";
import { normalizeGame } from "../src/api/client";
import { practiceEntriesToSend } from "../src/game/practice-entries";
import { MockError, project, readGuessInput, serverEntry } from "../src/mock/engine";
import { puzzleById } from "../src/mock/puzzles";
import type { GameState } from "../src/api/types";

describe("practice replay", () => {
  it("sends the server guess field back instead of an index alone", () => {
    const wire = practiceEntriesToSend([
      { index: 0, guess: "fig-lorem-hart" },
      { index: 1, guess: "scripture" },
    ]);
    expect(wire).toEqual([
      { index: 0, guess: "fig-lorem-hart" },
      { index: 1, guess: "scripture" },
    ]);
    expect(wire[0]).not.toEqual({ index: 0 });
  });

  it("plays three practice guesses when each prior entry comes back as guess", () => {
    const puzzle = puzzleById("px-classic-01");
    if (!puzzle || puzzle.game !== "classic") throw new Error("missing practice classic");
    const ids = ["fig-lorem-hart", "fig-dolor-vale", "fig-sit-amet"];
    let prior: { index: number; guess: string }[] = [];
    for (const id of ids) {
      const inputs = prior.map((entry) => readGuessInput(entry));
      const view = project(puzzle, [...inputs, readGuessInput({ guess_id: id })]);
      prior = view.entries.map(serverEntry);
      expect(view.entries).toHaveLength(prior.length);
      expect(prior.at(-1)?.guess).toBe(id);
      expect(prior.at(-1)).not.toHaveProperty("guess_id");
    }
    expect(prior).toHaveLength(3);
    expect(() => readGuessInput({ index: 0 })).toThrow(MockError);
  });

  it("replays a Scripture or Shakespeare round from the guess field", () => {
    const puzzle = puzzleById("px-sss-01");
    if (!puzzle) throw new Error("missing practice scripture or shakespeare");
    const first = project(puzzle, [readGuessInput({ answer: "scripture" })]);
    const prior = first.entries.map(serverEntry);
    expect(prior[0].guess).toBe("scripture");
    const second = project(puzzle, [...prior.map((entry) => readGuessInput(entry)), readGuessInput({ guess: "shakespeare" })]);
    expect(second.entries).toHaveLength(2);
    expect(second.status).toBe("in_progress");
  });

  it("keeps a finished result such as X/6", () => {
    const state = normalizeGame("classic", {
      game: "classic",
      puzzle_number: 7,
      status: "finished",
      prompt: { type: "none" },
      hints_unlocked: [],
      entries: [],
      max_guesses: 6,
      result: "X/6",
    } as GameState);
    expect(state.result).toBe("X/6");
  });

  it("keeps a finished Emoji result such as ✓", () => {
    const state = normalizeGame("emoji", {
      game: "emoji",
      puzzle_number: 7,
      status: "finished",
      prompt: { type: "none" },
      hints_unlocked: [],
      entries: [],
      max_guesses: 6,
      box: "green",
      result: "✓",
    } as GameState);
    expect(state.result).toBe("✓");
    expect(state.box).toBe("green");
  });
});