import type { GameId } from "./constants";
import type { GameState, Prompt } from "../api/types";

/**
 * The one trivia line the server sent. `prompt.text` on a Classic prompt is the
 * fixed "Name the character" line, so it is not a trivia line.
 * A top-level `trivia` field is kept when the practice start response sends one.
 */
export function classicTriviaLine(input: { trivia?: string | null; prompt: Prompt }): string | undefined {
  if (input.prompt.type === "classic" || input.prompt.type === "none") {
    const fromPrompt = input.prompt.trivia?.trim();
    if (fromPrompt) return fromPrompt;
  }
  const top = input.trivia?.trim();
  if (top) return top;
  return undefined;
}

export interface PracticeStart {
  practice_id: string;
  prompt: Prompt;
  max_guesses: number;
  trivia?: string | null;
  name_letters?: string | null;
}

/** Opening state for practice. Top-level trivia and name_letters are kept when the server sends them. */
export function practiceOpening(next: PracticeStart, game: GameId): GameState {
  return {
    game,
    puzzle_number: null,
    practice_id: next.practice_id,
    status: "not_started",
    prompt: next.prompt,
    hints_unlocked: [],
    entries: [],
    max_guesses: next.max_guesses,
    name_letters: next.name_letters ?? null,
    trivia: next.trivia ?? null,
  };
}
