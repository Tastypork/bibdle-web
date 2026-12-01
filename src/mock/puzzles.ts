export type RoundAnswer = "scripture" | "shakespeare";

export interface RoundSpec {
  text: string;
  answer: RoundAnswer;
  source: string;
}

interface BasePuzzle {
  id: string;
  description: string;
}

export interface ClassicPuzzle extends BasePuzzle {
  game: "classic";
  answerId: string;
}

export interface QuotePuzzle extends BasePuzzle {
  game: "quote";
  answerId: string;
  text: string;
  book: string;
  chapter: string;
  letter: string;
  reference: string;
}

export interface EmojiPuzzle extends BasePuzzle {
  game: "emoji";
  answerId: string;
  emoji: { glyph: string; meaning: string }[];
  hint: string;
}

export interface VersePuzzle extends BasePuzzle {
  game: "verse";
  answerBookId: string;
  text: string;
  reference: string;
}

export interface SssPuzzle extends BasePuzzle {
  game: "scripture-or-shakespeare";
  rounds: RoundSpec[];
}

export type Puzzle = ClassicPuzzle | QuotePuzzle | EmojiPuzzle | VersePuzzle | SssPuzzle;

const EMOJI = [
  { glyph: "🪨", meaning: "a round stone" },
  { glyph: "🌙", meaning: "a crescent moon" },
  { glyph: "🧵", meaning: "a loose thread" },
  { glyph: "🔔", meaning: "a small bell" },
];

export const PUZZLES: Puzzle[] = [
  { id: "daily-classic", game: "classic", answerId: "fig-lorem-hart", description: "A made-up poet who keeps a paper satchel." },
  { id: "px-classic-01", game: "classic", answerId: "fig-ipsum-wren", description: "A made-up walker with two invented jobs." },
  { id: "px-classic-02", game: "classic", answerId: "fig-dolor-vale", description: "A made-up leader from a sample wilderness." },
  { id: "px-classic-03", game: "classic", answerId: "fig-sit-amet", description: "A made-up elder of the sample mill." },
  {
    id: "daily-quote",
    game: "quote",
    answerId: "fig-sit-amet",
    text: "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore.",
    book: "Sample Book",
    chapter: "4",
    letter: "S",
    reference: "Sample Book 4:2",
    description: "Spoke only in placeholder sentences.",
  },
  {
    id: "px-quote-01",
    game: "quote",
    answerId: "fig-lorem-hart",
    text: "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo.",
    book: "Filler Folio",
    chapter: "9",
    letter: "L",
    reference: "Filler Folio 9:1",
    description: "A placeholder speaker, not a historical person.",
  },
  {
    id: "px-quote-02",
    game: "quote",
    answerId: "fig-dolor-vale",
    text: "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.",
    book: "Margin Notes",
    chapter: "2",
    letter: "D",
    reference: "Margin Notes 2:8",
    description: "Invented for the practice mock.",
  },
  {
    id: "daily-emoji",
    game: "emoji",
    answerId: "fig-dolor-vale",
    emoji: EMOJI,
    hint: "Keeps a bell in a sample valley.",
    description: "Shown with four ordinary emoji.",
  },
  {
    id: "px-emoji-01",
    game: "emoji",
    answerId: "fig-lorem-hart",
    emoji: [
      { glyph: "🍃", meaning: "a leaf" },
      { glyph: "📜", meaning: "a scroll" },
      { glyph: "🪶", meaning: "a feather" },
    ],
    hint: "Writes on leaves, in this sample only.",
    description: "A practice emoji row.",
  },
  {
    id: "px-emoji-02",
    game: "emoji",
    answerId: "fig-ipsum-wren",
    emoji: [
      { glyph: "🚶", meaning: "someone walking" },
      { glyph: "🐦", meaning: "a small bird" },
      { glyph: "📘", meaning: "a blue book" },
    ],
    hint: "Walks beside a paper bird.",
    description: "Another practice emoji row.",
  },
  {
    id: "daily-verse",
    game: "verse",
    answerBookId: "psalms",
    text: "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
    reference: "Psalms 1:1",
    description: "Placeholder verse text.",
  },
  {
    id: "px-verse-01",
    game: "verse",
    answerBookId: "john",
    text: "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
    reference: "John 1:1",
    description: "Placeholder verse text.",
  },
  {
    id: "px-verse-02",
    game: "verse",
    answerBookId: "genesis",
    text: "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur excepteur.",
    reference: "Genesis 1:1",
    description: "Placeholder verse text.",
  },
  {
    id: "daily-sss",
    game: "scripture-or-shakespeare",
    description: "Three placeholder passages.",
    rounds: [
      { text: "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor.", answer: "scripture", source: "Sample Book 1:1" },
      { text: "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi.", answer: "shakespeare", source: "The Tempest of Samples" },
      { text: "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum.", answer: "scripture", source: "Sample Book 2:4" },
    ],
  },
  {
    id: "px-sss-01",
    game: "scripture-or-shakespeare",
    description: "Practice passages.",
    rounds: [
      { text: "Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia.", answer: "shakespeare", source: "A Comedy of Placeholders" },
      { text: "Mollit anim id est laborum. Sed ut perspiciatis unde omnis iste natus.", answer: "scripture", source: "Filler Folio 3:3" },
      { text: "Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit.", answer: "scripture", source: "Margin Notes 5:1" },
    ],
  },
];

const BY_ID = new Map(PUZZLES.map((puzzle) => [puzzle.id, puzzle]));

export function puzzleById(id: string): Puzzle | undefined {
  return BY_ID.get(id);
}

export function dailyPuzzleId(game: Puzzle["game"]): string {
  if (game === "classic") return "daily-classic";
  if (game === "quote") return "daily-quote";
  if (game === "emoji") return "daily-emoji";
  if (game === "verse") return "daily-verse";
  return "daily-sss";
}

export function practicePool(game: Puzzle["game"]): Puzzle[] {
  return PUZZLES.filter((puzzle) => puzzle.game === game && puzzle.id.startsWith("px-"));
}
