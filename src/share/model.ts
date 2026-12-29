import type { BoxColor, EntryFeedback, GameState, GuessEntry, TraitTile } from "../api/types";
import { SHARE_URL } from "../config";
import {
  bucketCounts,
  canonicalEmojiUiResult,
  EMOJI_UI_MISSED,
  EMOJI_UI_SOLVED,
  emojiShareMark,
  resultColor,
} from "../game/result-color";

/** Angle brackets keep Discord from unfurling the link into an embed. */
const SHARE_LINK = `<${SHARE_URL}>`;
import { GAME_IDS, GAME_NAME, type GameId } from "../game/constants";

export type TileKind = "match" | "partial" | "miss" | "notStated" | "white" | "right" | "wrong";

export interface GridCell {
  kind: TileKind;
  arrow?: "up" | "down";
  /** Shown on the board. Never drawn on a card. */
  label?: string;
}

const BOX_EMOJI: Record<BoxColor, string> = {
  green: "🟩",
  yellow: "🟨",
  orange: "🟧",
  red: "🟥",
  gray: "⬛",
};

const TILE_EMOJI: Record<TileKind, string> = {
  match: "🟩",
  partial: "🟨",
  miss: "⬛",
  notStated: "⬛",
  white: "⬜",
  right: "🟩",
  wrong: "🟥",
};

/**
 * Up means the answer is earlier. Down means the answer is later.
 * Tiles, cards, help, and share text all use this map.
 * Assets: src/assets/art/c4-earlier.png (points up) and c4-later.png (points down).
 */
export function directionCue(arrow: "up" | "down"): {
  spoken: "Answer is earlier." | "Answer is later.";
  emoji: "⬆️" | "⬇️";
  asset: "C4.earlier" | "C4.later";
} {
  if (arrow === "up") return { spoken: "Answer is earlier.", emoji: "⬆️", asset: "C4.earlier" };
  return { spoken: "Answer is later.", emoji: "⬇️", asset: "C4.later" };
}

export function cellEmoji(cell: GridCell): string {
  const arrow = cell.arrow ? directionCue(cell.arrow).emoji : "";
  return `${TILE_EMOJI[cell.kind]}${arrow}`;
}

function traitCell(tile: TraitTile): GridCell {
  const arrow = tile.color === "green" ? undefined : tile.arrow;
  if (tile.not_stated) return { kind: "notStated", arrow, label: "Not stated" };
  const kind = tile.color === "green" ? "match" : tile.color === "yellow" ? "partial" : "miss";
  return { kind, arrow, label: tile.value };
}

function verseCell(feedback: Extract<EntryFeedback, { type: "verse" }>): GridCell {
  const arrow = feedback.color === "green" ? undefined : feedback.arrow;
  if (feedback.color === "green") return { kind: "match", label: feedback.book };
  if (feedback.color === "yellow") return { kind: "partial", arrow, label: feedback.book };
  if (feedback.color === "white") return { kind: "white", arrow, label: feedback.book };
  return { kind: "miss", arrow, label: feedback.book };
}

export function rowsFromEntries(game: GameId, entries: readonly GuessEntry[]): GridCell[][] {
  return entries.map((entry) => rowFromFeedback(game, entry.feedback));
}

export function rowFromFeedback(_game: GameId, feedback: EntryFeedback): GridCell[] {
  if (feedback.type === "classic") {
    const traits = feedback.traits;
    return [traits.testament, traits.book, traits.role, traits.people, traits.era, traits.gender].map(traitCell);
  }
  if (feedback.type === "verse") return [verseCell(feedback)];
  if (feedback.type === "scripture-or-shakespeare") {
    return [{ kind: feedback.correct ? "right" : "wrong", label: feedback.correct ? "Right" : "Wrong" }];
  }
  return [{ kind: feedback.correct ? "match" : "miss", label: feedback.correct ? "Right" : "Wrong" }];
}

export function entrySolved(feedback: EntryFeedback): boolean {
  if (feedback.type === "classic") return feedback.traits.testament.color === "green" && feedback.traits.book.color === "green" && feedback.traits.role.color === "green" && feedback.traits.people.color === "green" && feedback.traits.era.color === "green" && feedback.traits.gender.color === "green";
  if (feedback.type === "verse") return feedback.color === "green";
  return feedback.correct;
}

/** Guess count, round score, or a finished Emoji mark. A miss is X/6, except Emoji which uses ✗. This is not a point value. */
export function resultLabel(game: GameId, entries: readonly GuessEntry[], status: string): string {
  if (game === "scripture-or-shakespeare") {
    const right = entries.filter((entry) => entry.feedback.type === "scripture-or-shakespeare" && entry.feedback.correct).length;
    return `${right}/3`;
  }
  const solved = entries.some((entry) => entrySolved(entry.feedback));
  if (game === "emoji") {
    if (status !== "finished") return `${entries.length}/6`;
    return solved ? EMOJI_UI_SOLVED : EMOJI_UI_MISSED;
  }
  if (status === "finished" && !solved) return "X/6";
  return `${entries.length}/6`;
}

/**
 * Result shown on cards and in the UI.
 * A finished Emoji game prefers the server mark, then falls back to the entries.
 * Legacy N/6 and X/6 strings become ✓ or ✗.
 */
export function resultForState(state: Pick<GameState, "game" | "status" | "entries" | "result">): string {
  if (state.game === "emoji" && state.status === "finished") {
    return canonicalEmojiUiResult(state.result) ?? resultLabel(state.game, state.entries, state.status);
  }
  return resultLabel(state.game, state.entries, state.status);
}

/** Plain-text share mark. Finished Emoji uses ✅ or ❌. Other games keep their result label. */
export function shareResultForState(state: Pick<GameState, "game" | "status" | "entries" | "result">): string {
  const ui = resultForState(state);
  if (state.game !== "emoji" || state.status !== "finished") return ui;
  const mark = canonicalEmojiUiResult(ui);
  return mark ? emojiShareMark(mark) : ui;
}

/** Converts a finished Emoji UI mark into the share-text mark. Other results pass through. */
export function shareResultText(game: GameId, result: string | undefined): string {
  if (game !== "emoji" || !result) return result ?? "";
  const mark = canonicalEmojiUiResult(result);
  return mark ? emojiShareMark(mark) : result;
}

/**
 * Spoken result for a card or a square.
 * "Classic: missed, X out of 6", "Verse: solved in 5 of 6",
 * "Emoji: solved", "Scripture or Shakespeare: 3 of 3 correct".
 */
export function spokenResult(game: GameId, result: string): string {
  const name = GAME_NAME[game];
  if (game === "scripture-or-shakespeare") {
    const correct = /^\d+/.exec(result)?.[0] ?? "0";
    return `${name}: ${correct} of 3 correct`;
  }
  if (game === "emoji") {
    if (result === EMOJI_UI_MISSED || result === "❌" || result === "X" || result === "x" || /^x\/6$/i.test(result)) {
      return `${name}: missed`;
    }
    if (result === EMOJI_UI_SOLVED || result === "✅" || result === "✔") return `${name}: solved`;
    const used = /^([1-6])\/6$/.exec(result)?.[1];
    if (used) return `${name}: ${used} of 6 guesses used`;
    const finished = canonicalEmojiUiResult(result);
    if (finished === EMOJI_UI_MISSED) return `${name}: missed`;
    if (finished === EMOJI_UI_SOLVED) return `${name}: solved`;
    return `${name}: solved`;
  }
  if (/^x/i.test(result)) return `${name}: missed, X out of 6`;
  const used = /^\d+/.exec(result)?.[0] ?? "0";
  return `${name}: solved in ${used} of 6`;
}

/** Spoken name for a box when the page knows the color but not the exact count. The ranges come from `resultColor`. */
function bucketSpoken(game: GameId, box: Exclude<BoxColor, "gray">): string {
  const name = GAME_NAME[game];
  if (game === "scripture-or-shakespeare") {
    const right = bucketCounts(game, box)[0];
    if (right == null || right === 0) return `${name}: missed`;
    return spokenResult(game, `${right}/3`);
  }
  if (game === "emoji") {
    return box === "red" ? `${name}: missed` : `${name}: solved`;
  }
  const counts = bucketCounts(game, box);
  if (counts.length === 1) return spokenResult(game, `${counts[0]}/6`);
  if (counts.length > 1) return `${name}: solved in ${counts[0]} or ${counts[counts.length - 1]} of 6`;
  return `${name}: solved`;
}

/** Spoken name for one square when the page has a box color and, when known, the guess count. */
export function squareLabel(game: GameId, box: BoxColor | null | undefined, guessesUsed?: number, result?: string): string {
  if (result) return spokenResult(game, result);
  const name = GAME_NAME[game];
  if (!box || box === "gray") return `${name}: not played`;
  if (game === "emoji") return bucketSpoken(game, box);
  if (box === "red" && game !== "scripture-or-shakespeare") return spokenResult(game, "X/6");
  // Scripture or Shakespeare stores rounds played in `guesses_used`, not rounds right.
  if (game !== "scripture-or-shakespeare" && typeof guessesUsed === "number" && guessesUsed > 0) {
    return spokenResult(game, `${guessesUsed}/6`);
  }
  return bucketSpoken(game, box);
}

/**
 * Color for a game the player is looking at.
 * The API `box` wins. Otherwise the entries pick the scale inside `resultColor`.
 */
export function colorForState(state: Pick<GameState, "game" | "status" | "box" | "entries">): BoxColor | null {
  const game = state.game;
  if (game === "scripture-or-shakespeare") {
    const count =
      state.status === "finished"
        ? state.entries.filter((entry) => entry.feedback.type === "scripture-or-shakespeare" && entry.feedback.correct).length
        : undefined;
    return resultColor({ game, box: state.box, count });
  }
  const solvedNow = state.entries.some((entry) => entrySolved(entry.feedback));
  const solved = solvedNow ? true : state.status === "finished" ? false : undefined;
  return resultColor({
    game,
    box: state.box,
    solved,
    count: solved === undefined ? undefined : state.entries.length,
  });
}

type DayColorSource = {
  status: string;
  box?: BoxColor | null;
  guesses_used?: number;
};

/**
 * Color for one game on the day payload.
 * The API `box` wins. A 1-6 game finished in 1 to 5 guesses was solved, so the
 * count can fill in a missing box. Emoji uses the same 1-to-5 solve rule, then
 * paints that solve green. Six guesses may be a solve or a miss, and
 * Scripture or Shakespeare does not put rounds-right on this payload, so those
 * stay uncolored until the API sends `box`.
 */
export function resolveDayBox(game: GameId, day: DayColorSource | undefined): BoxColor | null {
  if (!day || day.status !== "finished") return null;
  const knownSolve =
    game !== "scripture-or-shakespeare" && typeof day.guesses_used === "number" && day.guesses_used >= 1 && day.guesses_used <= 5;
  return resultColor({
    game,
    box: day.box,
    solved: knownSolve ? true : undefined,
    count: knownSolve ? day.guesses_used : undefined,
  });
}

export function cardDescription(input: {
  kind: "game" | "day" | "practice";
  game: GameId;
  result: string;
  boxes?: (BoxColor | null)[];
  guesses?: (number | undefined)[];
}): string {
  if (input.kind === "day") {
    return GAME_IDS.map((id, index) => squareLabel(id, input.boxes?.[index] ?? null, input.guesses?.[index])).join(". ");
  }
  return spokenResult(input.game, input.result);
}

export interface ShareInput {
  practice: boolean;
  game: GameId | "day";
  puzzleNumber: number | null;
  box?: BoxColor | null;
  boxes?: (BoxColor | null)[];
  result?: string;
  rows?: GridCell[][];
}

export function buildShareText(input: ShareInput): string {
  if (input.game === "day") {
    const boxes = (input.boxes ?? []).map((box) => BOX_EMOJI[box ?? "gray"]).join("");
    const number = input.puzzleNumber ?? "";
    return [`Bibdle #${number}`, boxes, "Classic · Quote · Emoji · Verse · Scripture or Shakespeare", SHARE_LINK].join("\n");
  }
  const title = GAME_NAME[input.game];
  const headName = input.practice ? `Bibdle Practice ${title}` : `Bibdle #${input.puzzleNumber ?? ""} ${title}`;
  const mark = input.box ? BOX_EMOJI[input.box] : "";
  const result = shareResultText(input.game, input.result);
  const header = `${headName} ${mark} ${result}`.replace(/\s+/g, " ").trim();
  const rows = input.rows ?? [];
  const classicGlyph = (cell: GridCell) => (cell.arrow ? directionCue(cell.arrow).emoji : TILE_EMOJI[cell.kind]);
  const grid =
    input.game === "classic"
      ? rows.map((row) => row.map(classicGlyph).join(""))
      : input.game === "verse"
        ? [rows.map((row) => cellEmoji(row[0])).join(" ")]
        : [rows.map((row) => cellEmoji(row[0])).join("")];
  return [header, ...grid.filter((line) => line.length > 0), SHARE_LINK].join("\n");
}

export function shareTextForGame(state: GameState, practice: boolean): string {
  return buildShareText({
    practice,
    game: state.game,
    puzzleNumber: state.puzzle_number,
    box: colorForState(state),
    result: shareResultForState(state),
    rows: rowsFromEntries(state.game, state.entries),
  });
}

export function shareTextForDay(puzzleNumber: number | null, boxes: (BoxColor | null)[]): string {
  return buildShareText({ practice: false, game: "day", puzzleNumber, boxes });
}

export function dayBoxes(games: Record<GameId, DayColorSource>): (BoxColor | null)[] {
  return GAME_IDS.map((id) => {
    const day = games[id];
    if (!day || day.status !== "finished") return "gray";
    return resolveDayBox(id, day) ?? "gray";
  });
}

export const BOX_EMOJI_EXPORT = BOX_EMOJI;
