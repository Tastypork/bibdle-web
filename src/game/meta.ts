import type { BoxColor, PlayStatus } from "../api/types";
import { GUESS_CAP, ROUND_CAP, type GameId } from "./constants";
import { bucketCounts, EMOJI_UI_MISSED, EMOJI_UI_SOLVED } from "./result-color";

/** One short line that says what the game asks. */
export const GAME_ASK: Record<GameId, string> = {
  classic: "Name the character",
  quote: "Who said it?",
  emoji: "Who is this?",
  verse: "Which book is it from?",
  "scripture-or-shakespeare": "Which one wrote it?",
};

export function capFor(game: GameId): number {
  return game === "scripture-or-shakespeare" ? ROUND_CAP : GUESS_CAP;
}

/** The words under a finished game's name. They never include an answer. */
export function resultWords(game: GameId, box: BoxColor | null | undefined, guessesUsed?: number): string {
  if (game === "scripture-or-shakespeare") {
    if (box === "green" || box === "yellow" || box === "orange" || box === "red") {
      const right = bucketCounts(game, box)[0];
      if (right == null || right === 0) return "None right";
      return `${right} of 3 right`;
    }
    return "None right";
  }
  if (game === "emoji") {
    if (box === "green" || box === "yellow" || box === "orange") return EMOJI_UI_SOLVED;
    return EMOJI_UI_MISSED;
  }
  if (!box || box === "red" || box === "gray") return "Not solved";
  if (typeof guessesUsed === "number" && guessesUsed > 0) return guessesUsed === 1 ? "Solved in 1 guess" : `Solved in ${guessesUsed} guesses`;
  const counts = bucketCounts(game, box);
  if (counts.length === 1) return counts[0] === 1 ? "Solved in 1 guess" : `Solved in ${counts[0]} guesses`;
  if (counts.length > 1) return `Solved in ${counts[0]} or ${counts[counts.length - 1]} guesses`;
  return "Solved";
}

/** The status line on a game card on the Today screen. */
export function cardStatus(game: GameId, status: PlayStatus, guessesUsed: number | undefined, box: BoxColor | undefined, available = true): string {
  if (!available) return "No puzzle today";
  if (status === "finished") return resultWords(game, box, guessesUsed);
  const cap = capFor(game);
  if (status === "in_progress") {
    const used = guessesUsed ?? 0;
    if (game === "scripture-or-shakespeare") return `Round ${Math.min(used + 1, cap)} of ${cap}`;
    if (game === "emoji") return `${used}/${cap}`;
    return `${used} of ${cap} guesses used`;
  }
  return GAME_ASK[game];
}

/** "Tue, Dec 8" from a Pacific date string such as 2026-12-08. */
export function shortDate(datePt: string | undefined): string {
  if (!datePt) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePt);
  if (!match) return datePt;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
}

/** "2h 39m" above an hour, "39m 05s" under it. */
export function shortRemaining(hours: number, minutes: number, seconds: number): string {
  if (hours > 0) return `${hours}h ${String(minutes).padStart(2, "0")}m`;
  return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}
