import type { BoxColor, EntryFeedback, GameState, GuessEntry, TraitTile } from "../api/types";
import { SHARE_URL } from "../config";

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

/** Guess count or round score. A miss is X/6. This is not a point value. */
export function resultLabel(game: GameId, entries: readonly GuessEntry[], status: string): string {
  if (game === "scripture-or-shakespeare") {
    const right = entries.filter((entry) => entry.feedback.type === "scripture-or-shakespeare" && entry.feedback.correct).length;
    return `${right}/3`;
  }
  const solved = entries.some((entry) => entrySolved(entry.feedback));
  if (status === "finished" && !solved) return "X/6";
  return `${entries.length}/6`;
}

/**
 * Spoken result for a card or a square.
 * "Classic: missed, X out of 6", "Verse: solved in 5 of 6",
 * "Scripture or Shakespeare: 3 of 3 correct".
 */
export function spokenResult(game: GameId, result: string): string {
  const name = GAME_NAME[game];
  if (game === "scripture-or-shakespeare") {
    const correct = /^\d+/.exec(result)?.[0] ?? "0";
    return `${name}: ${correct} of 3 correct`;
  }
  if (/^x/i.test(result)) return `${name}: missed, X out of 6`;
  const used = /^\d+/.exec(result)?.[0] ?? "0";
  return `${name}: solved in ${used} of 6`;
}

/** Spoken name for one square when the page has a box color and, when known, the guess count. */
export function squareLabel(game: GameId, box: BoxColor | null | undefined, guessesUsed?: number, result?: string): string {
  if (result) return spokenResult(game, result);
  const name = GAME_NAME[game];
  if (!box || box === "gray") return `${name}: not played`;
  if (game === "scripture-or-shakespeare") {
    if (box === "green") return spokenResult(game, "3/3");
    if (box === "yellow") return spokenResult(game, "2/3");
    return `${name}: missed`;
  }
  if (box === "red") return spokenResult(game, "X/6");
  if (typeof guessesUsed === "number" && guessesUsed > 0) return spokenResult(game, `${guessesUsed}/6`);
  if (box === "green") return spokenResult(game, "1/6");
  if (box === "yellow") return `${name}: solved in 2 or 3 of 6`;
  return `${name}: solved in 4, 5, or 6 of 6`;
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
  const header = `${headName} ${mark} ${input.result ?? ""}`.replace(/\s+/g, " ").trim();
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
    box: state.box ?? null,
    result: resultLabel(state.game, state.entries, state.status),
    rows: rowsFromEntries(state.game, state.entries),
  });
}

export function shareTextForDay(puzzleNumber: number | null, boxes: (BoxColor | null)[]): string {
  return buildShareText({ practice: false, game: "day", puzzleNumber, boxes });
}

export function dayBoxes(games: Record<GameId, { box?: BoxColor; status: string }>): (BoxColor | null)[] {
  return GAME_IDS.map((id) => (games[id].status === "finished" ? games[id].box ?? "gray" : "gray"));
}

export const BOX_EMOJI_EXPORT = BOX_EMOJI;
