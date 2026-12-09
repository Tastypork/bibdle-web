import type { BoxColor } from "../api/types";
import type { GameId } from "./constants";

/**
 * A finished result. Gray means not played, so it is not one of these buckets.
 * The API already sends this as `box` on a game and on a day, and as `boxes` on a board row.
 */
export type ResultBucket = Exclude<BoxColor, "gray">;

export interface ResultColorInput {
  game: GameId;
  /**
   * Color the API already sent (`GameState.box` or `DayGame.box`).
   * Green, yellow, orange, and red win over the local scale.
   * Gray and a missing box fall through.
   */
  box?: BoxColor | null;
  /** True when a 1-6 game was solved. A miss is false. Scripture or Shakespeare ignores this. */
  solved?: boolean;
  /**
   * 1-6 games: guesses used.
   * Scripture or Shakespeare: rounds right, from 0 to 3.
   */
  count?: number;
}

function fromServer(box: BoxColor | null | undefined): ResultBucket | null {
  if (box === "green" || box === "yellow" || box === "orange" || box === "red") return box;
  return null;
}

/** Classic, Quote, Emoji, Verse, and practice of those games: 1-2 green, 3-4 yellow, 5-6 orange, miss red. */
function guessBucket(solved: boolean | undefined, count: number | undefined): ResultBucket | null {
  if (solved === false) return "red";
  if (solved !== true || typeof count !== "number") return null;
  if (count === 1 || count === 2) return "green";
  if (count === 3 || count === 4) return "yellow";
  if (count === 5 || count === 6) return "orange";
  return null;
}

/** Scripture or Shakespeare: 3 right green, 2 yellow, 1 orange, none red. */
function scriptureBucket(right: number | undefined): ResultBucket | null {
  if (right === 3) return "green";
  if (right === 2) return "yellow";
  if (right === 1) return "orange";
  if (right === 0) return "red";
  return null;
}

/**
 * MARK: games that are neither a 1-6 guess game nor Scripture or Shakespeare.
 * No color scale until the designer rules. Do not reuse the guess scale or the
 * round scale here.
 */
function unscaledBucket(game: GameId): ResultBucket | null {
  void game;
  return null;
}

/** The one place a day's result color is chosen. Callers pass the API box when they have it. */
export function resultColor(input: ResultColorInput): ResultBucket | null {
  const sent = fromServer(input.box);
  if (sent) return sent;
  switch (input.game) {
    case "scripture-or-shakespeare":
      return scriptureBucket(input.count);
    case "classic":
    case "quote":
    case "emoji":
    case "verse":
      return guessBucket(input.solved, input.count);
    default:
      return unscaledBucket(input.game);
  }
}

/** Counts on this game's scale that land in the bucket. Red on a 1-6 game is a miss, so it has no count. */
export function bucketCounts(game: GameId, color: ResultBucket): number[] {
  if (game === "scripture-or-shakespeare") {
    return [0, 1, 2, 3].filter((count) => resultColor({ game, count }) === color);
  }
  if (game === "classic" || game === "quote" || game === "emoji" || game === "verse") {
    if (color === "red") return [];
    return [1, 2, 3, 4, 5, 6].filter((count) => resultColor({ game, solved: true, count }) === color);
  }
  return [];
}

function joinCounts(counts: number[]): string {
  if (counts.length <= 1) return String(counts[0] ?? "");
  if (counts.length === 2) return `${counts[0]} or ${counts[1]}`;
  return `${counts.slice(0, -1).join(", ")} or ${counts[counts.length - 1]}`;
}

/** Help line for Classic, Quote, Emoji, and Verse. Comes from the same buckets as `resultColor`. */
export function guessScalePhrase(color: BoxColor): string {
  if (color === "gray") return "Not played";
  if (color === "red") return "Not solved";
  const counts = bucketCounts("classic", color);
  if (counts.length === 0) return "Solved";
  return `Solved on guess ${joinCounts(counts)}`;
}

/** Help line for Scripture or Shakespeare. Comes from the same buckets as `resultColor`. */
export function scriptureScalePhrase(color: BoxColor): string {
  if (color === "gray") return "Not played";
  const right = bucketCounts("scripture-or-shakespeare", color)[0];
  if (right == null || right === 0) return "None right";
  return `${right} right`;
}
