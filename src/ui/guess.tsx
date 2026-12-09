import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { BookEntry, CharacterEntry, GuessEntry } from "../api/types";
import { art } from "../assets/manifest";
import { displayName, matchEntries, resolveGuess, type ListEntry, type MatchMode } from "../game/alias";
import { SearchIcon } from "./icons";
import { Button, ScrollArea, Segmented, cx } from "./kit";
import { HAPTIC, buzz } from "./motion";
import { Sheet } from "./sheet";

const SECTIONS = ["Law", "History", "Wisdom", "Prophets", "Gospels", "Acts and Epistles", "Revelation"];

interface Props {
  mode: "characters" | "books";
  characters: CharacterEntry[];
  books: BookEntry[];
  entries: GuessEntry[];
  /** A guess is on its way to the server. */
  busy: boolean;
  /** A message from the server about the last guess. */
  error: string | null;
  onSubmit: (id: string) => void;
  /** True while the field has focus on a touch screen, which is when the keyboard is up. */
  onTyping: (typing: boolean) => void;
}

function coarsePointer(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
}

/** The guess row, pinned to the bottom of the board: the satchel, the field, and Guess. */
export function Composer({ mode, characters, books, entries, busy, error, onSubmit, onTyping }: Props) {
  const list = mode === "books" ? books : characters;
  const matchMode: MatchMode = mode === "books" ? "book" : "character";
  const noun = mode === "books" ? "book" : "name";
  const [query, setQuery] = useState("");
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [listDismissed, setListDismissed] = useState(false);
  const [openSatchel, setOpenSatchel] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const guessed = useMemo(
    () => new Set(entries.flatMap((entry) => [entry.guess_id, entry.guess].filter((id): id is string => Boolean(id)))),
    [entries],
  );
  const matches = useMemo(() => matchEntries(list, query, matchMode), [list, matchMode, query]);
  const visible = matches.slice(0, 40);
  const comboOpen = !listDismissed && query.trim().length > 0 && matches.length > 0 && !openSatchel;
  const shown = message ?? error;

  useEffect(() => {
    if (!comboOpen) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${highlight}"]`)?.scrollIntoView({ block: "nearest" });
  }, [comboOpen, highlight]);

  function pick(entry: ListEntry) {
    setPickedId(entry.id);
    setQuery(displayName(entry));
    setHighlight(0);
    setMessage(null);
    setListDismissed(true);
    setOpenSatchel(false);
  }

  function submit(source: "enter" | "guess") {
    if (busy) return;
    const result = resolveGuess({ query, pickedId, matches, guessedIds: guessed, source, noun });
    if (!result.ok) {
      setMessage(result.message);
      setShake((value) => value + 1);
      buzz(HAPTIC.wrong);
      if (result.code === "ambiguous") setListDismissed(false);
      return;
    }
    setMessage(null);
    setQuery("");
    setPickedId(null);
    // On a phone the keyboard covers the board. Let it go so the new row can be seen.
    if (coarsePointer()) inputRef.current?.blur();
    onSubmit(result.id);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlight((index) => Math.min(index + 1, Math.max(visible.length - 1, 0)));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlight((index) => Math.max(index - 1, 0));
    } else if (event.key === "Escape") {
      setQuery("");
      setPickedId(null);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (comboOpen && visible[highlight] && visible[highlight].entry.id !== pickedId) {
        pick(visible[highlight].entry);
        return;
      }
      submit("enter");
    }
  }

  return (
    <form
      className="composer"
      onSubmit={(event) => {
        event.preventDefault();
        submit("guess");
      }}
    >
      {shown && (
        <p className="composer-note" role="alert">
          {shown}
        </p>
      )}
      <div className="composer-row" data-shake={shake === 0 ? undefined : shake % 2 ? "a" : "b"}>
        <button
          type="button"
          className="satchel-btn"
          aria-expanded={openSatchel}
          aria-label={openSatchel ? "Close the satchel" : "Open the satchel"}
          onClick={() => setOpenSatchel((open) => !open)}
        >
          <img src={openSatchel ? art["B6.open.normal"] : art["B6.closed.normal"]} alt="" width={44} height={44} />
        </button>
        <div className="field">
          <input
            ref={inputRef}
            data-testid="guess-input"
            role="combobox"
            aria-expanded={comboOpen}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={comboOpen ? `${listId}-${highlight}` : undefined}
            aria-label={noun === "book" ? "Guess a book" : "Guess a name"}
            placeholder={noun === "book" ? "Type a book" : "Type a name"}
            value={query}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="words"
            spellCheck={false}
            enterKeyHint="go"
            onFocus={() => onTyping(coarsePointer())}
            onBlur={() => onTyping(false)}
            onChange={(event) => {
              setQuery(event.target.value);
              setPickedId(null);
              setListDismissed(false);
              setHighlight(0);
              setMessage(null);
            }}
            onKeyDown={onKeyDown}
          />
        </div>
        <Button type="submit" testId="guess-submit" disabled={busy}>
          Guess
        </Button>
      </div>
      {comboOpen && (
        <ul className="combo scroll" id={listId} role="listbox" ref={listRef} aria-label={noun === "book" ? "Matching books" : "Matching names"}>
          {visible.map((match, index) => {
            const guessedRow = guessed.has(match.entry.id);
            return (
              <li
                key={match.entry.id}
                id={`${listId}-${index}`}
                data-index={index}
                role="option"
                aria-selected={index === highlight}
                aria-disabled={guessedRow}
                className={cx("combo-row", index === highlight && "active", guessedRow && "struck")}
                onPointerDown={(event) => event.preventDefault()}
                onMouseEnter={() => setHighlight(index)}
                onClick={() => {
                  if (!guessedRow) pick(match.entry);
                }}
              >
                <span>{displayName(match.entry)}</span>
                {guessedRow && <span className="already">already guessed</span>}
              </li>
            );
          })}
          {matches.length > visible.length && <li className="combo-more">Type more letters to narrow this list.</li>}
        </ul>
      )}
      {openSatchel && <Satchel mode={mode} characters={characters} books={books} guessed={guessed} onClose={() => setOpenSatchel(false)} onPick={pick} />}
    </form>
  );
}

type Testament = "Both" | "Old" | "New";

const TESTAMENTS: readonly { id: Testament; label: string }[] = [
  { id: "Both", label: "Both" },
  { id: "Old", label: "Old Testament" },
  { id: "New", label: "New Testament" },
];

/** Every name or book you can guess, in a sheet that scrolls by touch. */
function Satchel({
  mode,
  characters,
  books,
  guessed,
  onClose,
  onPick,
}: {
  mode: "characters" | "books";
  characters: CharacterEntry[];
  books: BookEntry[];
  guessed: Set<string>;
  onClose: () => void;
  onPick: (entry: ListEntry) => void;
}) {
  const [query, setQuery] = useState("");
  const [testament, setTestament] = useState<Testament>("Both");
  const scroller = useRef<HTMLDivElement>(null);

  const names = useMemo(() => {
    const filtered = testament === "Both" ? characters : characters.filter((entry) => entry.testament === testament);
    const rows = query.trim() ? matchEntries(filtered, query, "character").map((match) => match.entry) : [...filtered];
    return rows.sort((a, b) => displayName(a).localeCompare(displayName(b)) || a.id.localeCompare(b.id));
  }, [characters, query, testament]);

  const groups = useMemo(() => {
    const byLetter = new Map<string, ListEntry[]>();
    for (const entry of names) {
      const letter = displayName(entry).charAt(0).toLocaleUpperCase();
      const group = byLetter.get(letter);
      if (group) group.push(entry);
      else byLetter.set(letter, [entry]);
    }
    return [...byLetter.entries()];
  }, [names]);

  const bookGroups = useMemo(() => groupBooks(books, testament, query), [books, testament, query]);

  function jump(letter: string) {
    scroller.current?.querySelector<HTMLElement>(`[data-letter="${letter}"]`)?.scrollIntoView({ block: "start" });
  }

  const empty = mode === "books" ? bookGroups.length === 0 : names.length === 0;

  return (
    <Sheet label={mode === "books" ? "Books" : "Names"} title={mode === "books" ? "Books" : "Names"} onClose={onClose} size="tall" side className="satchel">
      <div className="satchel-tools">
        <label className="field field-search">
          <SearchIcon size={18} />
          <input
            aria-label={mode === "books" ? "Search books" : "Search names"}
            placeholder={mode === "books" ? "Search books" : "Search names"}
            value={query}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <Segmented label="Testament" options={TESTAMENTS} value={testament} onChange={setTestament} />
      </div>
      <div className="satchel-list">
        <ScrollArea className="satchel-scroll" innerRef={scroller} watch={`${query}:${testament}:${mode}`} label={mode === "books" ? "Book list" : "Name list"}>
          {mode === "books"
            ? bookGroups.map((group) => (
                <section key={group.section} className="name-group">
                  <h3 className="name-letter">
                    {group.section}
                    <span>{group.testament}</span>
                  </h3>
                  <div className="name-grid name-grid-books">
                    {group.books.map((book) => (
                      <NameButton key={book.id} entry={book} guessed={guessed.has(book.id)} onPick={onPick} />
                    ))}
                  </div>
                </section>
              ))
            : groups.map(([letter, entries]) => (
                <section key={letter} className="name-group" data-letter={letter}>
                  <h3 className="name-letter">{letter}</h3>
                  <div className="name-grid">
                    {entries.map((entry) => (
                      <NameButton key={entry.id} entry={entry} guessed={guessed.has(entry.id)} onPick={onPick} />
                    ))}
                  </div>
                </section>
              ))}
          {empty && <p className="satchel-empty">{mode === "books" ? "No book matches that." : "No name matches that."}</p>}
        </ScrollArea>
        {mode === "characters" && groups.length > 6 && (
          <div className="alpha" role="group" aria-label="Jump to a letter">
            {groups.map(([letter]) => (
              <button key={letter} type="button" onClick={() => jump(letter)}>
                {letter}
              </button>
            ))}
          </div>
        )}
      </div>
    </Sheet>
  );
}

function groupBooks(books: BookEntry[], testament: Testament, query: string): { section: string; testament: string; books: BookEntry[] }[] {
  const wanted = query.trim() ? new Set(matchEntries(books, query, "book").map((match) => match.entry.id)) : null;
  const groups: { section: string; testament: string; books: BookEntry[] }[] = [];
  for (const section of SECTIONS) {
    const group = books
      .filter((book) => book.section === section && (testament === "Both" || book.testament === testament) && (!wanted || wanted.has(book.id)))
      .sort((a, b) => a.order - b.order);
    if (group.length === 0) continue;
    groups.push({ section, testament: group[0].testament === "Old" ? "Old Testament" : "New Testament", books: group });
  }
  return groups;
}

function NameButton({ entry, guessed, onPick }: { entry: ListEntry; guessed: boolean; onPick: (entry: ListEntry) => void }) {
  return (
    <button type="button" className={cx("name-row", guessed && "struck")} disabled={guessed} onClick={() => onPick(entry)}>
      <span>{displayName(entry)}</span>
      {guessed && <span className="already">already guessed</span>}
    </button>
  );
}
