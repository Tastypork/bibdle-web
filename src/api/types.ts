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
  /**
   * Quote hints use first_letter, then book, then chapter.
   * `letters` is the Classic mask (same string as `name_letters`) if the server sends it here.
   * The client shows a hint only after the server includes it. It does not invent the next one.
   */
  id: "book" | "chapter" | "first_letter" | "letters" | "testament" | "section" | "chapter_count" | "written";
  label: string;
  value: string;
}

export type Prompt =
  | { type: "none"; trivia?: string }
  | { type: "classic"; text: string; trivia?: string }
  | { type: "text"; text: string }
  | {
      type: "emoji";
      /** Revealed glyphs in order. A "?" entry is a slot the server has not unlocked. */
      emoji: string[];
      /**
       * Extra "?" slots that follow `emoji` when the array holds only revealed glyphs.
       * Omitted on older payloads: the row shows the glyphs that arrived, and no invented placeholders.
       */
      hidden?: number;
    }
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
  /**
   * Classic display-name mask from the server. "_" is a letter not yet unlocked.
   * Spaces, hyphens, and apostrophes stay. Absent when no letter is unlocked,
   * and absent on older payloads. The client does not build this from an answer.
   */
  name_letters?: string | null;
  /**
   * One Classic trivia line for this puzzle, when the practice start response sends it
   * as its own field. Absent when the server has not sent one. The prompt's own
   * `trivia` field is the usual place on `{ type: "classic" }`.
   */
  trivia?: string | null;
  entries: GuessEntry[];
  max_guesses: number;
  box?: BoxColor | null;
  /** Present on a finished game, for example "3/6", "X/6", or Emoji "✓" / "✗". */
  result?: string;
  reveal?: Reveal;
  streak?: GameStreaks;
}

export interface DayGame {
  status: PlayStatus;
  guesses_used?: number;
  box?: BoxColor;
  /** False when this game has no puzzle today. Absent on older payloads, which means available. */
  available?: boolean;
}

export interface DayResponse {
  puzzle_number: number | null;
  date_pt: string;
  next_reset_at: string;
  games: Record<GameId, DayGame>;
  help_seen_at: string | null;
  /** The player's daily streak. Absent on older servers. */
  streak?: { daily?: StreakPair };
}

/** One row of a server scoreboard or leaderboard. Points are never sent. */
export interface BoardRow {
  rank: number;
  player: { discord_user_id: string; display_name: string; avatar: string | null };
  /** Today's five boxes in game order. Gray means not finished. */
  boxes: BoxColor[];
  in_progress: GameId[];
  streak: number;
  days_played?: number;
  days_in_period?: number;
}

export type BoardPeriod = "today" | "week" | "month" | "all";

export interface BoardResponse {
  rows: BoardRow[];
  date_pt?: string;
  puzzle_number?: number | null;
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
