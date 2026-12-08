import type { GameId } from "./constants";

/** Hidden once the game is finished, including on the reveal. */
export function guessesLeftText(game: GameId, status: string, used: number, max: number): string | null {
  if (status === "finished") return null;
  if (game === "scripture-or-shakespeare") {
    return `Round ${Math.min(used + 1, max)} of ${max}`;
  }
  return `${Math.max(max - used, 0)} guesses left`;
}
