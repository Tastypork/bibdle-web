import { useEffect, useRef, useState } from "react";
import type { BookEntry, CharacterEntry, GameState, GuessEntry, HintUnlock, Prompt } from "../api/types";
import { art, type ArtId } from "../assets/manifest";
import { classicTriviaLine } from "../game/classic-prompt";
import type { GameId } from "../game/constants";
import { GAME_ASK } from "../game/meta";
import { guessLabel } from "../game/practice-entries";
import { directionCue, rowFromFeedback, type GridCell, type TileKind } from "../share/model";
import { ChevronDownIcon } from "./icons";
import { ScrollArea, cx } from "./kit";

const TILE_SRC: Record<TileKind, ArtId> = {
  match: "C3.match",
  partial: "C3.partial",
  miss: "C3.miss",
  notStated: "C3.notStated",
  white: "C3.verseWhite",
  right: "C3b.right",
  wrong: "C3b.wrong",
};

const STATE: Record<TileKind, string> = {
  match: "Match",
  partial: "Partial",
  miss: "Miss",
  notStated: "Not stated",
  white: "Same Testament",
  right: "Right",
  wrong: "Wrong",
};

const VERSE_WORDS: Record<TileKind, string> = {
  match: "Right book",
  partial: "Same section",
  white: "Same Testament",
  miss: "Wrong Testament",
  notStated: "Wrong Testament",
  right: "Right book",
  wrong: "Wrong Testament",
};

export const CLASSIC_CATEGORIES = ["Testament", "Book", "Role", "People", "Era", "Gender"] as const;

/** What a tile says out loud: its category, its state, its value, and which way the answer lies. */
export function tileSpoken(cell: GridCell, category?: string): string {
  const cue = cell.arrow ? directionCue(cell.arrow) : null;
  const value = cell.label && cell.label !== STATE[cell.kind] ? cell.label : "";
  return [category, STATE[cell.kind], value, cue?.spoken.replace(/\.$/, "")].filter(Boolean).join(". ") + ".";
}

/** The value under a Classic tile. The category label already says "Testament". */
export function tileValue(cell: GridCell, category?: string): string {
  const label = cell.label ?? "";
  return category === "Testament" ? label.replace(/\s*Testament$/i, "") : label;
}

/** One square of feedback. The picture carries a mark as well as a color. */
export function TileView({ cell, category, size }: { cell: GridCell; category?: string; size?: number }) {
  const cue = cell.arrow ? directionCue(cell.arrow) : null;
  return (
    <span className="tile" role="img" aria-label={tileSpoken(cell, category)} data-kind={cell.kind} style={size ? { width: size, height: size } : undefined}>
      <img className="tile-face" src={art[TILE_SRC[cell.kind]]} alt="" />
      {cue && <img className="tile-arrow" src={art[cue.asset]} alt="" />}
    </span>
  );
}

/** Server-sent Classic mask. "_" is still hidden. This does not know the answer. */
export function LetterMask({ pattern }: { pattern: string }) {
  const spoken = pattern
    .split("")
    .map((ch) => (ch === "_" ? "blank" : ch === " " ? "space" : ch))
    .join(" ");
  return (
    <p className="letter-mask" data-testid="letter-mask" aria-label={`Revealed letters: ${spoken}`}>
      {Array.from(pattern).map((ch, index) => (
        <span key={index} className={ch === "_" ? "letter letter-blank" : ch === " " ? "letter letter-gap" : "letter letter-shown"}>
          {ch === " " ? "\u00a0" : ch}
        </span>
      ))}
    </p>
  );
}

export function letterPattern(state: GameState): string | undefined {
  const direct = state.name_letters?.trim();
  if (direct) return direct;
  const fromHint = state.hints_unlocked.find((hint) => hint.id === "letters")?.value?.trim();
  return fromHint || undefined;
}

export function emojiSlots(prompt: Extract<Prompt, { type: "emoji" }>): string[] {
  if (prompt.emoji.some((glyph) => glyph === "?")) return prompt.emoji;
  const hidden = prompt.hidden ?? 0;
  if (hidden <= 0) return prompt.emoji;
  return [...prompt.emoji, ...Array.from({ length: hidden }, () => "?")];
}

/** Hints the server has unlocked, as small labelled chips. The Classic letters have their own row. */
export function HintChips({ hints }: { hints: HintUnlock[] }) {
  const shown = hints.filter((hint) => hint.id !== "letters");
  if (shown.length === 0) return null;
  return (
    <ul className="hints" aria-label="Hints">
      {shown.map((hint) => (
        <li key={hint.id} className={cx("hint", hint.id === "written" && "hint-wide")} data-testid={`hint-${hint.id}`}>
          <span className="hint-label">{hint.label}</span>
          <span className="hint-value">{hint.value}</span>
        </li>
      ))}
    </ul>
  );
}

/** The question, on one card: what the game asks and what the puzzle gives you to go on. */
export function PromptCard({ state }: { state: GameState }) {
  const game = state.game;
  const prompt = state.prompt;
  const letters = game === "classic" ? letterPattern(state) : undefined;
  const hints = <HintChips hints={state.hints_unlocked} />;

  if (game === "classic" || prompt.type === "classic") {
    const line = classicTriviaLine(state);
    return (
      <section className="prompt prompt-classic" aria-label="Puzzle">
        <h2 className="prompt-ask" data-testid="classic-prompt">
          {GAME_ASK.classic}
        </h2>
        {line && <p className="prompt-trivia">{line}</p>}
        {letters && <LetterMask pattern={letters} />}
        {hints}
      </section>
    );
  }

  if (prompt.type === "emoji") {
    const slots = emojiSlots(prompt);
    const hidden = slots.filter((glyph) => glyph === "?").length;
    return (
      <section className="prompt prompt-emoji" aria-label="Puzzle">
        <h2 className="prompt-ask">{GAME_ASK.emoji}</h2>
        <p className="emoji-row" data-testid="emoji-row" aria-label={`${slots.length - hidden} emoji shown, ${hidden} hidden`}>
          {slots.map((glyph, index) => (
            <span key={`${glyph}-${index}`} className={glyph === "?" ? "emoji-slot is-hidden" : "emoji-slot"}>
              {glyph}
            </span>
          ))}
        </p>
        {state.status !== "finished" && hidden > 0 && <p className="prompt-note">Each wrong guess reveals another emoji.</p>}
        {hints}
      </section>
    );
  }

  if (prompt.type === "text" || prompt.type === "passage") {
    return (
      <section className="prompt prompt-passage" aria-label="Puzzle">
        <h2 className="prompt-ask">
          {GAME_ASK[game]}
          {prompt.type === "passage" && (
            <span className="prompt-round num">
              {prompt.round} of {prompt.total}
            </span>
          )}
        </h2>
        <ScrollArea className="passage-scroll" watch={prompt.text}>
          <blockquote className="passage" data-testid="passage">
            {prompt.text}
          </blockquote>
        </ScrollArea>
        {hints}
      </section>
    );
  }

  return hints ? <section className="prompt">{hints}</section> : null;
}

function classicSummary(cells: GridCell[]): string {
  return cells.map((cell, index) => tileSpoken(cell, CLASSIC_CATEGORIES[index])).join(" ");
}

/** A Classic guess. Closed, it is one line: the name and six small squares. Open, it shows what each square means. */
function ClassicGuess({
  number,
  name,
  cells,
  open,
  fresh,
  canToggle,
  onToggle,
}: {
  number: number;
  name: string;
  cells: GridCell[];
  open: boolean;
  fresh: boolean;
  canToggle: boolean;
  onToggle: () => void;
}) {
  const head = (
    <>
      <span className="guess-no num" aria-hidden="true">
        {number}
      </span>
      <span className="guess-name">{name}</span>
      <span className="chips" aria-hidden="true">
        {cells.map((cell, index) => (
          <span key={index} className="chip-tile">
            <img src={art[TILE_SRC[cell.kind]]} alt="" />
            {cell.arrow && <img className="tile-arrow" src={art[directionCue(cell.arrow).asset]} alt="" />}
          </span>
        ))}
      </span>
      {canToggle && (
        <span className="guess-chevron" aria-hidden="true">
          <ChevronDownIcon size={18} />
        </span>
      )}
    </>
  );
  return (
    <li className={cx("guess", "guess-classic", open && "is-open", fresh && "is-fresh")} data-testid="guess-row" data-open={open}>
      {canToggle ? (
        <button type="button" className="guess-head" aria-expanded={open} aria-label={`Guess ${number}: ${name}. ${open ? "" : classicSummary(cells)}`.trim()} onClick={onToggle}>
          {head}
        </button>
      ) : (
        <div className="guess-head">{head}</div>
      )}
      <div className="tiles-wrap">
        <div className="tiles" data-testid="tiles">
          {cells.map((cell, index) => {
            const category = CLASSIC_CATEGORIES[index];
            return (
              <div key={category} className="tile-col" style={{ "--i": index } as React.CSSProperties}>
                <span className="tile-cat" aria-hidden="true">
                  {category}
                </span>
                <TileView cell={cell} category={category} />
                <span className="tile-value" aria-hidden="true" lang="en">
                  {tileValue(cell, category)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </li>
  );
}

/** A guess in the games that answer with one mark: right or wrong, or a Verse tile with its arrow. */
function PlainGuess({ number, name, cell, game, fresh }: { number: number; name: string; cell: GridCell; game: GameId; fresh: boolean }) {
  const cue = cell.arrow ? directionCue(cell.arrow) : null;
  // Quote and Emoji answer right or wrong, so they use the round marks and those words.
  const kind: TileKind = game === "verse" ? cell.kind : cell.kind === "match" || cell.kind === "right" ? "right" : "wrong";
  const words = game === "verse" ? VERSE_WORDS[kind] : STATE[kind];
  return (
    <li
      className={cx("guess", "guess-plain", game === "verse" && "guess-stacked", fresh && "is-fresh")}
      data-testid="guess-row"
      data-kind={kind}
    >
      <div className="guess-head">
        <span className="guess-no num" aria-hidden="true">
          {number}
        </span>
        <span className="guess-copy">
          <span className="guess-name">{name}</span>
          <span className="guess-words">
            {words}
            {cue && <span className="guess-way">{cell.arrow === "up" ? "earlier" : "later"}</span>}
          </span>
        </span>
        <span className="chip-tile chip-tile-lg" aria-hidden="true">
          <img src={art[TILE_SRC[kind]]} alt="" />
          {cue && <img className="tile-arrow" src={art[cue.asset]} alt="" />}
        </span>
      </div>
    </li>
  );
}

function entryName(entry: GuessEntry, characters: CharacterEntry[], books: BookEntry[]): string {
  if (entry.feedback.type === "scripture-or-shakespeare") {
    return `Passage ${entry.index + 1}: ${entry.feedback.source === "scripture" ? "Scripture" : "Shakespeare"}`;
  }
  if (entry.feedback.type === "verse" && entry.feedback.book) return entry.feedback.book;
  return guessLabel(entry.guess, characters, books);
}

/**
 * The guesses so far, newest first. In Classic the newest guess is open and the older ones
 * are single lines; a tap opens one. While the keyboard is up, every guess is a single line.
 */
export function GuessList({
  game,
  entries,
  characters,
  books,
  compact,
  allOpen,
  empty,
  flat = false,
}: {
  game: GameId;
  entries: GuessEntry[];
  characters: CharacterEntry[];
  books: BookEntry[];
  /** The keyboard is up, so nothing is open. */
  compact: boolean;
  /** There is room to show every guess open. */
  allOpen: boolean;
  empty?: React.ReactNode;
  /** No scrolling of its own. The list sits inside something that already scrolls. */
  flat?: boolean;
}) {
  const newest = entries.length > 0 ? entries[entries.length - 1].index : null;
  const [open, setOpen] = useState<number | null>(newest);
  const seen = useRef(entries.length);
  const [fresh, setFresh] = useState<number | null>(null);

  useEffect(() => {
    if (entries.length > seen.current && newest !== null) {
      setOpen(newest);
      setFresh(newest);
    }
    seen.current = entries.length;
  }, [entries.length, newest]);

  if (entries.length === 0) return flat ? null : <div className="guesses guesses-empty">{empty}</div>;

  const ordered = [...entries].reverse();
  const list = (
    <ol className="guess-list" aria-label="Your guesses, newest first">
      {ordered.map((entry) => {
        const cells = rowFromFeedback(game, entry.feedback);
        const name = entryName(entry, characters, books);
        if (game === "classic") {
          const isOpen = allOpen || (!compact && open === entry.index);
          return (
            <ClassicGuess
              key={entry.index}
              number={entry.index + 1}
              name={name}
              cells={cells}
              open={isOpen}
              fresh={fresh === entry.index}
              canToggle={!allOpen}
              onToggle={() => setOpen((current) => (current === entry.index && !compact ? null : entry.index))}
            />
          );
        }
        return <PlainGuess key={entry.index} number={entry.index + 1} name={name} cell={cells[0]} game={game} fresh={fresh === entry.index} />;
      })}
    </ol>
  );
  if (flat) return list;
  return (
    <ScrollArea className="guesses" watch={`${entries.length}:${open}:${compact}:${allOpen}`} testId="guesses">
      {list}
    </ScrollArea>
  );
}
