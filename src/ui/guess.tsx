import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { BookEntry, CharacterEntry, GuessEntry } from "../api/types";
import { art } from "../assets/manifest";
import { matchEntries, matchLabel, resolveGuess, type ListEntry } from "../game/alias";
import b6 from "../assets/spec/b6-slices.json";
import { sliceFrom, sliceStyle } from "./chrome";

const SECTIONS = ["Law", "History", "Wisdom", "Prophets", "Gospels", "Acts and Epistles", "Revelation"];
const panelSlice = (b6 as { "satchel-panel-frame": { slice_insets_at_2x_ltrb: number[] } })["satchel-panel-frame"].slice_insets_at_2x_ltrb;

const ROW = 52;

interface Props {
  mode: "characters" | "books";
  characters: CharacterEntry[];
  books: BookEntry[];
  entries: GuessEntry[];
  disabled: boolean;
  onSubmit: (id: string) => void;
}

export function GuessBar({ mode, characters, books, entries, disabled, onSubmit }: Props) {
  const list = mode === "books" ? books : characters;
  const noun = mode === "books" ? "book" : "name";
  const [query, setQuery] = useState("");
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [listDismissed, setListDismissed] = useState(false);
  const [openSatchel, setOpenSatchel] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [pressed, setPressed] = useState(false);
  const listId = useId();
  const guessed = useMemo(
    () => new Set(entries.flatMap((entry) => [entry.guess_id, entry.guess].filter((id): id is string => Boolean(id)))),
    [entries],
  );
  const matches = useMemo(() => matchEntries(list, query), [list, query]);
  const visible = matches.slice(0, 8);
  const comboOpen = !listDismissed && query.trim().length > 0 && matches.length > 0 && !openSatchel;

  function pick(entry: ListEntry) {
    const match = matches.find((item) => item.entry.id === entry.id) ?? { entry };
    setPickedId(entry.id);
    setQuery(matchLabel(match));
    setHighlight(0);
    setMessage(null);
    setListDismissed(true);
    setOpenSatchel(false);
  }

  function submit(source: "enter" | "guess") {
    const result = resolveGuess({ query, pickedId, matches, guessedIds: guessed, source, noun });
    if (!result.ok) {
      setMessage(result.message);
      return;
    }
    setMessage(null);
    setQuery("");
    setPickedId(null);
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
      if (matches.length > 1 && visible[highlight] && event.shiftKey) {
        pick(visible[highlight].entry);
        return;
      }
      submit("enter");
    }
  }

  const satchelSrc = openSatchel
    ? pressed
      ? art["B6.open.pressed"]
      : art["B6.open.normal"]
    : pressed
      ? art["B6.closed.pressed"]
      : art["B6.closed.normal"];

  return (
    <div className="guess-bar">
      <div className="combo">
        <div className="field" style={sliceStyle("input-field", art["E1.input-field"])}>
          <input
            data-testid="guess-input"
            role="combobox"
            aria-expanded={comboOpen}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={comboOpen ? `${listId}-${highlight}` : undefined}
            aria-label={noun === "book" ? "Guess a book" : "Guess a name"}
            placeholder={noun === "book" ? "Type a book" : "Type a name"}
            value={query}
            disabled={disabled}
            autoComplete="off"
            spellCheck={false}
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
        {comboOpen && (
          <ul className="combo-list" id={listId} role="listbox" style={sliceStyle("autocomplete-list", art["E1.autocomplete-list"])}>
            {visible.map((match, index) => {
              const guessedRow = guessed.has(match.entry.id);
              return (
                <li key={match.entry.id} id={`${listId}-${index}`} role="option" aria-selected={index === highlight} aria-disabled={guessedRow}>
                  <button
                    type="button"
                    className={index === highlight ? "combo-row active" : "combo-row"}
                    disabled={guessedRow}
                    onMouseEnter={() => setHighlight(index)}
                    onClick={() => pick(match.entry)}
                  >
                    <span>{matchLabel(match)}</span>
                    {guessedRow && <span className="already">already guessed</span>}
                  </button>
                </li>
              );
            })}
            {matches.length > visible.length && <li className="combo-more">{matches.length - visible.length} more in the satchel</li>}
          </ul>
        )}
      </div>
      <button
        type="button"
        className="satchel-btn"
        aria-expanded={openSatchel}
        aria-label={openSatchel ? "Close the satchel" : "Open the satchel"}
        disabled={disabled}
        onMouseEnter={(event) => {
          if (!openSatchel && !pressed) event.currentTarget.querySelector("img")?.setAttribute("src", art["B6.closed.hover"]);
        }}
        onMouseLeave={(event) => {
          event.currentTarget.querySelector("img")?.setAttribute("src", satchelSrc);
          setPressed(false);
        }}
        onMouseDown={() => setPressed(true)}
        onMouseUp={() => setPressed(false)}
        onClick={() => setOpenSatchel((open) => !open)}
      >
        <img src={satchelSrc} alt="" />
      </button>
      <button type="button" className="text-btn primary" data-testid="guess-submit" disabled={disabled} onClick={() => submit("guess")} style={sliceStyle("button-primary-normal", art["E1.button-primary-normal"])}>
        Guess
      </button>
      {message && (
        <p className="guess-message" role="alert">
          {message}
        </p>
      )}
      {openSatchel && (
        <Satchel
          mode={mode}
          characters={characters}
          books={books}
          guessed={guessed}
          onClose={() => setOpenSatchel(false)}
          onPick={pick}
        />
      )}
    </div>
  );
}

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
  const [testament, setTestament] = useState<"Both" | "Old" | "New">("Both");
  const dialog = useRef<HTMLDivElement>(null);
  const sorted = useMemo(() => {
    const source = mode === "books" ? books : characters;
    const filtered = testament === "Both" ? source : source.filter((entry) => entry.testament === testament);
    if (!query.trim() || mode === "books") {
      return [...filtered].sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
    }
    return matchEntries(filtered, query).map((match) => ({ ...match.entry, same_name_label: labelFor(match.entry, match.matchedAlias) }));
  }, [books, characters, mode, query, testament]);

  useEffect(() => {
    dialog.current?.querySelector<HTMLElement>("input, button")?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="satchel-backdrop" onMouseDown={onClose}>
      <div
        className="satchel-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={mode === "books" ? "Books" : "Names"}
        ref={dialog}
        style={sliceFrom(panelSlice, art["B6.panel"])}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="satchel-head">
          <h2>{mode === "books" ? "Books" : "Names"}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <img src={art["E4.close"]} alt="" />
          </button>
        </div>
        {mode === "characters" && (
          <>
            <div className="field" style={sliceStyle("input-field", art["E1.input-field"])}>
              <input aria-label="Search names" placeholder="Search names" value={query} onChange={(event) => setQuery(event.target.value)} />
            </div>
            <div className="filters" role="group" aria-label="Testament">
              {(["Both", "Old", "New"] as const).map((value) => (
                <button key={value} type="button" aria-pressed={testament === value} className={testament === value ? "chip on" : "chip"} onClick={() => setTestament(value)}>
                  {value === "Both" ? "Both" : value === "Old" ? "Old Testament" : "New Testament"}
                </button>
              ))}
            </div>
            <Alpha onJump={(letter) => {
              const index = sorted.findIndex((entry) => entry.name.toUpperCase().startsWith(letter));
              const scroller = dialog.current?.querySelector<HTMLElement>(".vlist");
              if (scroller && index >= 0) scroller.scrollTop = index * ROW;
            }} />
          </>
        )}
        {mode === "books" ? (
          <BookList books={books} guessed={guessed} onPick={onPick} />
        ) : (
          <VirtualNames items={sorted} guessed={guessed} onPick={onPick} />
        )}
      </div>
    </div>
  );
}

function labelFor(entry: ListEntry, alias?: string): string | undefined {
  const base = entry.same_name_label;
  if (!alias) return base;
  return `${base ? `${base} ` : ""}(also ${alias})`;
}

function Alpha({ onJump }: { onJump: (letter: string) => void }) {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  return (
    <div className="alpha" aria-label="Jump to a letter">
      {letters.map((letter) => (
        <button key={letter} type="button" onClick={() => onJump(letter)}>
          {letter}
        </button>
      ))}
    </div>
  );
}

function NameButton({ entry, guessed, onPick }: { entry: ListEntry; guessed: boolean; onPick: (entry: ListEntry) => void }) {
  const text = entry.same_name_label ? `${entry.name}, ${entry.same_name_label}` : entry.name;
  return (
    <button type="button" className={guessed ? "name-row struck" : "name-row"} disabled={guessed} onClick={() => onPick(entry)}>
      <span>{text}</span>
      {guessed && <span className="already">already guessed</span>}
    </button>
  );
}

function VirtualNames({ items, guessed, onPick }: { items: ListEntry[]; guessed: Set<string>; onPick: (entry: ListEntry) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scroll, setScroll] = useState(0);
  const [height, setHeight] = useState(360);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setHeight(el.clientHeight || 360);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const start = Math.max(0, Math.floor(scroll / ROW) - 4);
  const count = Math.ceil(height / ROW) + 8;
  const slice = items.slice(start, start + count);
  return (
    <div className="vlist" ref={ref} onScroll={(event) => setScroll(event.currentTarget.scrollTop)}>
      <div style={{ height: items.length * ROW, position: "relative" }}>
        {slice.map((entry, index) => (
          <div key={entry.id} style={{ position: "absolute", top: (start + index) * ROW, height: ROW, left: 0, right: 0 }}>
            <NameButton entry={entry} guessed={guessed.has(entry.id)} onPick={onPick} />
          </div>
        ))}
      </div>
    </div>
  );
}

function BookList({ books, guessed, onPick }: { books: BookEntry[]; guessed: Set<string>; onPick: (entry: ListEntry) => void }) {
  let testament = "";
  return (
    <div className="book-list">
      {SECTIONS.map((section) => {
        const rows = books.filter((book) => book.section === section).sort((a, b) => a.order - b.order);
        if (rows.length === 0) return null;
        const heading = rows[0].testament === "Old" ? "Old Testament" : "New Testament";
        const showTestament = heading !== testament;
        if (showTestament) testament = heading;
        return (
          <section key={section}>
            {showTestament && <h3>{heading}</h3>}
            <h4>{section}</h4>
            <ul>
              {rows.map((book) => (
                <li key={book.id}>
                  <NameButton entry={book} guessed={guessed.has(book.id)} onPick={onPick} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
