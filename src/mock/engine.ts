import type { BoxColor, EntryFeedback, GameState, GuessEntry, HintUnlock, Prompt, Reveal, TraitTile } from "../api/types";
import { displayName } from "../game/alias";
import type { GameId } from "../game/constants";
import { resultColor } from "../game/result-color";
import { bookById } from "./books";
import { CHARACTERS, characterById, ERAS, type ServerCharacter } from "./characters";
import { classicRevealCount, leadingLetters } from "./letters";
import { puzzleById, type Puzzle, type RoundAnswer } from "./puzzles";

export class MockError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export interface GuessInput {
  guess_id?: string;
  answer?: string;
}

const TRAIT_ORDER = ["testament", "book", "role", "people", "era", "gender"] as const;

function tile(value: string, color: TraitTile["color"], extra: Partial<TraitTile> = {}): TraitTile {
  return { value, color, ...extra };
}

function classicTraits(guess: ServerCharacter, answer: ServerCharacter): EntryFeedback {
  const guessBook = bookById(guess.bookId);
  const answerBook = bookById(answer.bookId);
  const testament = !guess.testament
    ? tile("Not stated", "gray", { not_stated: true })
    : tile(guess.testament === "Old" ? "Old Testament" : "New Testament", guess.testament === answer.testament ? "green" : "gray");

  let book: TraitTile;
  if (!guessBook) book = tile("Not stated", "gray", { not_stated: true });
  else if (guess.bookId === answer.bookId) book = tile(guessBook.name, "green");
  else if (answerBook && guessBook.section === answerBook.section) book = tile(guessBook.name, "yellow");
  else book = tile(guessBook.name, "gray");

  let role: TraitTile;
  if (!guess.roles) role = tile("Not stated", "gray", { not_stated: true });
  else if (!answer.roles) role = tile(guess.roles.join(", "), "gray");
  else {
    const shared = guess.roles.filter((item) => answer.roles?.includes(item));
    const same = shared.length === answer.roles.length && guess.roles.length === answer.roles.length;
    role = tile(guess.roles.join(", "), same ? "green" : shared.length > 0 ? "yellow" : "gray");
  }

  let people: TraitTile;
  if (!guess.people) people = tile("Not stated", "gray", { not_stated: true });
  else if (guess.people === answer.people) people = tile(guess.people, "green");
  else if (guess.israelite && answer.israelite) people = tile(guess.people, "yellow");
  else people = tile(guess.people, "gray");

  let era: TraitTile;
  if (!guess.era || !answer.era) era = tile(guess.era ?? "Not stated", "gray", guess.era ? {} : { not_stated: true });
  else {
    const gi = ERAS.indexOf(guess.era as (typeof ERAS)[number]);
    const ai = ERAS.indexOf(answer.era as (typeof ERAS)[number]);
    if (gi === ai) era = tile(guess.era, "green");
    else {
      const arrow = ai < gi ? "up" : "down";
      era = tile(guess.era, Math.abs(gi - ai) === 1 ? "yellow" : "gray", { arrow });
    }
  }

  const gender = !guess.gender
    ? tile("Not stated", "gray", { not_stated: true })
    : tile(guess.gender, guess.gender === answer.gender ? "green" : "gray");

  return { type: "classic", traits: { testament, book, role, people, era, gender } };
}

function assertTraits(feedback: EntryFeedback) {
  if (feedback.type !== "classic") return;
  for (const key of TRAIT_ORDER) {
    if (!feedback.traits[key]) throw new Error(`missing ${key}`);
  }
}

function verseFeedback(guessId: string, answerId: string): EntryFeedback {
  const guess = bookById(guessId);
  const answer = bookById(answerId);
  if (!guess || !answer) throw new MockError(400, "invalid_guess", "That book isn't on the list.");
  if (guess.id === answer.id) return { type: "verse", book: guess.name, color: "green" };
  const arrow = answer.order < guess.order ? "up" : "down";
  if (guess.section === answer.section) return { type: "verse", book: guess.name, color: "yellow", arrow };
  if (guess.testament === answer.testament) return { type: "verse", book: guess.name, color: "white", arrow };
  return { type: "verse", book: guess.name, color: "gray", arrow };
}

function requireCharacter(id: string | undefined): ServerCharacter {
  const person = id ? characterById(id) : undefined;
  if (!person) throw new MockError(400, "invalid_guess", "That name isn't on the list.");
  return person;
}

function feedbackFor(puzzle: Puzzle, input: GuessInput, priorWrong: number): { feedback: EntryFeedback; correct: boolean; guess: string } {
  if (puzzle.game === "scripture-or-shakespeare") {
    const answer = input.answer;
    if (answer !== "scripture" && answer !== "shakespeare") {
      throw new MockError(400, "invalid_guess", "Choose Scripture or Shakespeare.");
    }
    const round = puzzle.rounds[priorWrong];
    const correct = answer === round.answer;
    return {
      feedback: { type: "scripture-or-shakespeare", correct, source: round.answer },
      correct,
      guess: answer === "scripture" ? "Scripture" : "Shakespeare",
    };
  }
  if (puzzle.game === "verse") {
    if (!input.guess_id) throw new MockError(400, "invalid_guess", "That book isn't on the list.");
    const feedback = verseFeedback(input.guess_id, puzzle.answerBookId);
    const correct = feedback.type === "verse" && feedback.color === "green";
    return { feedback, correct, guess: feedback.type === "verse" ? feedback.book : "" };
  }
  const person = requireCharacter(input.guess_id);
  if (puzzle.game === "classic") {
    const answer = requireCharacter(puzzle.answerId);
    const feedback = classicTraits(person, answer);
    assertTraits(feedback);
    return { feedback, correct: person.id === answer.id, guess: person.name };
  }
  const correct = person.id === puzzle.answerId;
  if (puzzle.game === "quote") return { feedback: { type: "quote", correct }, correct, guess: person.name };
  return { feedback: { type: "emoji", correct }, correct, guess: person.name };
}

function hintsFor(puzzle: Puzzle, wrong: number): HintUnlock[] {
  const hints: HintUnlock[] = [];
  if (puzzle.game === "quote") {
    if (wrong >= 1) hints.push({ id: "first_letter", label: "First letter", value: puzzle.letter });
    if (wrong >= 3) hints.push({ id: "book", label: "Book", value: puzzle.book });
    if (wrong >= 4) hints.push({ id: "chapter", label: "Chapter", value: puzzle.chapter });
  }
  if (puzzle.game === "emoji") {
    if (wrong >= puzzle.emoji.length) hints.push({ id: "written", label: "Clue", value: puzzle.hint });
  }
  if (puzzle.game === "verse") {
    const book = bookById(puzzle.answerBookId);
    if (book && wrong >= 1) hints.push({ id: "testament", label: "Testament", value: book.testament === "Old" ? "Old Testament" : "New Testament" });
    if (book && wrong >= 2) hints.push({ id: "section", label: "Section", value: book.section });
    if (book && wrong >= 3) hints.push({ id: "chapter_count", label: "Chapters", value: String(book.chapters) });
  }
  return hints;
}

function emojiShown(puzzle: Extract<Puzzle, { game: "emoji" }>, entries: GuessEntry[], finished: boolean): number {
  if (finished) return puzzle.emoji.length;
  const wrong = entries.filter((entry) => !isCorrect(entry)).length;
  return Math.min(puzzle.emoji.length, 1 + wrong);
}

function promptFor(puzzle: Puzzle, entries: GuessEntry[], finished: boolean): Prompt {
  if (puzzle.game === "quote" || puzzle.game === "verse") return { type: "text", text: puzzle.text };
  if (puzzle.game === "emoji") {
    const count = emojiShown(puzzle, entries, finished);
    const hidden = puzzle.emoji.length - count;
    return {
      type: "emoji",
      emoji: puzzle.emoji.slice(0, count).map((item) => item.glyph),
      ...(hidden > 0 ? { hidden } : {}),
    };
  }
  if (puzzle.game === "scripture-or-shakespeare") {
    const round = Math.min(entries.length, puzzle.rounds.length - 1);
    const passage = puzzle.rounds[entries.length < puzzle.rounds.length ? entries.length : round];
    return { type: "passage", text: passage.text, round: Math.min(entries.length + 1, puzzle.rounds.length), total: puzzle.rounds.length };
  }
  return { type: "classic", text: "Name the character" };
}

function portraitUrl(puzzle: Puzzle): string | undefined {
  if (puzzle.game !== "classic" && puzzle.game !== "quote" && puzzle.game !== "emoji") return undefined;
  if (puzzle.id.startsWith("px-")) {
    return `/api/practice/${puzzle.game}/portrait?practice_id=${encodeURIComponent(puzzle.id)}`;
  }
  return `/api/game/${puzzle.game}/portrait`;
}

function isCorrect(entry: GuessEntry): boolean {
  const feedback = entry.feedback;
  if (feedback.type === "verse") return feedback.color === "green";
  if (feedback.type === "classic") {
    return feedback.traits.testament.color === "green" && feedback.traits.gender.color === "green" && feedback.traits.book.color === "green" && feedback.traits.role.color === "green" && feedback.traits.people.color === "green" && feedback.traits.era.color === "green";
  }
  return feedback.correct;
}

/** Same shape as a finished server `result`, for example "3/6", "X/6", or Emoji "✓" / "✗". */
function practiceResult(puzzle: Puzzle, entries: GuessEntry[]): string {
  if (puzzle.game === "scripture-or-shakespeare") {
    return `${entries.filter(isCorrect).length}/3`;
  }
  if (puzzle.game === "emoji") {
    return entries.some(isCorrect) ? "\u2713" : "\u2717";
  }
  return entries.some(isCorrect) ? `${entries.length}/6` : "X/6";
}

function boxFor(puzzle: Puzzle, entries: GuessEntry[], finished: boolean): BoxColor | undefined {
  if (!finished) return undefined;
  const game = puzzle.game;
  if (game === "scripture-or-shakespeare") {
    return resultColor({ game, count: entries.filter(isCorrect).length }) ?? undefined;
  }
  return resultColor({ game, solved: entries.some(isCorrect), count: entries.length }) ?? undefined;
}

function revealFor(puzzle: Puzzle, entries: GuessEntry[], finished: boolean): Reveal | undefined {
  if (!finished) return undefined;
  if (puzzle.game === "classic" || puzzle.game === "quote" || puzzle.game === "emoji") {
    const person = characterById(puzzle.answerId);
    const reveal: Reveal = {
      answer: person?.name ?? "Unknown",
      description: puzzle.description,
      character_id: puzzle.answerId,
      portrait_url: portraitUrl(puzzle),
    };
    if (puzzle.game === "quote") reveal.reference = puzzle.reference;
    if (puzzle.game === "emoji") reveal.emoji = puzzle.emoji;
    return reveal;
  }
  if (puzzle.game === "verse") {
    const book = bookById(puzzle.answerBookId);
    return { answer: book?.name ?? puzzle.answerBookId, reference: puzzle.reference, description: puzzle.description };
  }
  return {
    answer: `${entries.filter(isCorrect).length} of 3`,
    description: puzzle.description,
    rounds: entries.map((entry, index) => ({
      text: puzzle.rounds[index]?.text ?? "",
      correct: isCorrect(entry),
      source: entry.feedback.type === "scripture-or-shakespeare" ? entry.feedback.source : "scripture",
    })),
  };
}

export function project(puzzle: Puzzle, inputs: GuessInput[]): GameState {
  const entries: GuessEntry[] = [];
  const seen = new Set<string>();
  inputs.forEach((input, index) => {
    const key = input.guess_id ?? input.answer ?? "";
    // The three rounds are separate passages, so the same answer can come up again.
    if (puzzle.game !== "scripture-or-shakespeare" && seen.has(key)) {
      throw new MockError(400, "invalid_guess", "You already tried that one.");
    }
    seen.add(key);
    const result = feedbackFor(puzzle, input, index);
    entries.push({ index, guess_id: input.guess_id, answer: input.answer, guess: result.guess, feedback: result.feedback });
  });
  const max = puzzle.game === "scripture-or-shakespeare" ? 3 : 6;
  const solved = entries.some(isCorrect);
  const finished = puzzle.game === "scripture-or-shakespeare" ? entries.length >= 3 : solved || entries.length >= max;
  const wrong = entries.filter((entry) => !isCorrect(entry)).length;
  const game = puzzle.game as GameId;
  const answer = puzzle.game === "classic" ? characterById(puzzle.answerId) : undefined;
  const letters = !finished && answer ? classicRevealCount(wrong) : 0;
  return {
    game,
    puzzle_number: puzzle.id.startsWith("daily-") ? 7 : null,
    practice_id: puzzle.id.startsWith("px-") ? puzzle.id : undefined,
    status: entries.length === 0 ? "not_started" : finished ? "finished" : "in_progress",
    prompt: promptFor(puzzle, entries, finished),
    hints_unlocked: hintsFor(puzzle, wrong),
    name_letters: letters > 0 && answer ? leadingLetters(displayName(answer), letters) || null : null,
    entries,
    max_guesses: max,
    box: boxFor(puzzle, entries, finished),
    result: finished ? practiceResult(puzzle, entries) : undefined,
    reveal: revealFor(puzzle, entries, finished),
    streak: finished && puzzle.id.startsWith("daily-")
      ? {
          game: { current: 1, best: 1 },
          daily: { current: 1, best: 1 },
          ...(boxFor(puzzle, entries, true) !== "red" ? { solve: { current: 1, best: 1 } } : {}),
        }
      : undefined,
  };
}

export function appendGuess(puzzle: Puzzle, inputs: GuessInput[], next: GuessInput, index: number): GuessInput[] {
  if (index < inputs.length) {
    const prev = inputs[index];
    const same = (prev.guess_id ?? "") === (next.guess_id ?? "") && (prev.answer ?? "") === (next.answer ?? "");
    if (same) return inputs;
    throw new MockError(409, "bad_index", "That guess number was already used.");
  }
  if (index !== inputs.length) throw new MockError(409, "bad_index", "Guesses have to be sent in order.");
  const current = project(puzzle, inputs);
  if (current.status === "finished") throw new MockError(409, "game_finished", "This game is already finished.");
  const key = next.guess_id ?? next.answer ?? "";
  if (puzzle.game !== "scripture-or-shakespeare" && inputs.some((input) => (input.guess_id ?? input.answer) === key)) {
    throw new MockError(400, "invalid_guess", "You already tried that one.");
  }
  project(puzzle, [...inputs, next]);
  return [...inputs, next];
}

export function loadPuzzle(id: string): Puzzle {
  const puzzle = puzzleById(id);
  if (!puzzle) throw new MockError(404, "not_found", "No puzzle today.");
  return puzzle;
}

/** The practice/daily entry shape: `guess` is the id or scripture/shakespeare, never a display name. */
export function serverEntry(entry: GuessEntry): { index: number; guess: string; feedback: EntryFeedback } {
  const guess =
    entry.answer === "scripture" || entry.answer === "shakespeare"
      ? entry.answer
      : entry.guess_id || entry.guess;
  return { index: entry.index, guess, feedback: entry.feedback };
}

/**
 * Reads a practice entry or the new guess. Accepts `guess` (what the server
 * returned), `guess_id`, or `answer`. An index with none of those is invalid.
 */
export function readGuessInput(value: unknown): GuessInput {
  if (!value || typeof value !== "object") {
    throw new MockError(400, "invalid_guess", "That guess isn't on the list.");
  }
  const row = value as { guess_id?: string; answer?: string; guess?: string };
  if (row.guess_id) return { guess_id: row.guess_id, answer: row.answer };
  if (row.answer === "scripture" || row.answer === "shakespeare") return { answer: row.answer };
  if (row.guess === "scripture" || row.guess === "shakespeare") return { answer: row.guess };
  if (typeof row.guess === "string" && row.guess) return { guess_id: row.guess };
  throw new MockError(400, "invalid_guess", "That guess isn't on the list.");
}

export function roundAnswer(value: string | undefined): RoundAnswer | undefined {
  if (value === "scripture" || value === "shakespeare") return value;
  return undefined;
}

export const CHARACTER_COUNT = CHARACTERS.length;
