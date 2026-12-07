import type { GameId } from "../game/constants";

export type BoxColor = "green" | "yellow" | "orange" | "red" | "gray";
export type PlayStatus = "not_started" | "in_progress" | "finished";

export interface TraitTile {
  value: string;
  color: "green" | "yellow" | "gray";
  arrow?: "up" | "down";
  not_stated?: boolean;
}

export interface ClassicTraits {
  testament: TraitTile;
  book: TraitTile;
  role: TraitTile;
  people: TraitTile;
  era: TraitTile;
  gender: TraitTile;
}

export type VerseColor = "green" | "yellow" | "white" | "gray";
export type PassageSource = "scripture" | "shakespeare";

/** Feedback shapes from api-contract v0.2. There is no untyped fallback. */
export type EntryFeedback =
  | { type: "classic"; traits: ClassicTraits }
  | { type: "quote"; correct: boolean }
  | { type: "emoji"; correct: boolean }
  | { type: "verse"; book: string; color: VerseColor; arrow?: "up" | "down" }
  | { type: "scripture-or-shakespeare"; correct: boolean; source: PassageSource };

export interface GuessEntry {
  index: number;
  guess_id?: string;
  answer?: string;
  /**
   * The value the server stores for this guess: a guess-list id, or
   * "scripture" / "shakespeare". Practice replays must send it back.
   */
  guess: string;
  feedback: EntryFeedback;
}

export interface HintUnlock {
  id: "book" | "chapter" | "first_letter" | "testament" | "section" | "chapter_count" | "written";
  label: string;
  value: string;
}

export type Prompt =
  | { type: "none" }
  | { type: "text"; text: string }
  | { type: "emoji"; emoji: string[] }
  | { type: "passage"; text: string; round: number; total: number };

export interface EmojiMeaning {
  glyph: string;
  meaning: string;
}

export interface Reveal {
  answer: string;
  reference?: string;
  description?: string;
  character_id?: string;
  portrait_url?: string;
  emoji?: EmojiMeaning[];
  rounds?: { text: string; correct: boolean; source: PassageSource }[];
}

export interface StreakPair {
  current: number;
  best: number;
}

export interface GameStreaks {
  game?: StreakPair;
  solve?: StreakPair;
  perfect?: StreakPair;
  daily?: StreakPair;
}

export interface GameState {
  game: GameId;
  puzzle_number: number | null;
  practice_id?: string;
  status: PlayStatus;
  prompt: Prompt;
  hints_unlocked: HintUnlock[];
  entries: GuessEntry[];
  max_guesses: number;
  box?: BoxColor | null;
  /** Present on a finished game, for example "3/6" or "X/6". */
  result?: string;
  reveal?: Reveal;
  streak?: GameStreaks;
}

export interface DayGame {
  status: PlayStatus;
  guesses_used?: number;
  box?: BoxColor;
}

export interface DayResponse {
  puzzle_number: number | null;
  date_pt: string;
  next_reset_at: string;
  games: Record<GameId, DayGame>;
  help_seen_at: string | null;
}

export interface AuthUser {
  id: string;
  global_name: string | null;
  avatar_url: string | null;
}

export interface AuthResponse {
  access_token: string;
  session_token: string;
  expires_at: string;
  user: AuthUser;
}

export interface CharacterEntry {
  id: string;
  name: string;
  same_name_label?: string;
  aliases: string[];
  testament: "Old" | "New";
}

export interface BookEntry {
  id: string;
  name: string;
  aliases: string[];
  testament: "Old" | "New";
  section: string;
  order: number;
  chapters: number;
}

export interface GuessLists {
  characters: CharacterEntry[];
  books: BookEntry[];
}

export interface ApiFailure {
  error: { code: string; message: string };
}
