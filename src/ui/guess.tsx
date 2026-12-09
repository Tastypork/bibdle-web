import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { BookEntry, CharacterEntry, GuessEntry } from "../api/types";
import { art } from "../assets/manifest";
import { displayName, matchEntries, resolveGuess, type ListEntry, type MatchMode } from "../game/alias";
import b6 from "../assets/spec/b6-slices.json";
import { sliceFrom, sliceStyle } from "./chrome";

const SECTIONS = ["Law", "History", "Wisdom", "Prophets", "Gospels", "Acts and Epistles", "Revelation"];
const panelSlice = (b6 as { "satchel-panel-frame": { slice_insets_at_2x_ltrb: number[] } })["satchel-panel-frame"].slice_insets_at_2x_ltrb;
const ROW = 48;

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
  const matchMode: MatchMode = mode === "books" ? "book" : "character";
  const noun = mode === "books" ? "book" : "name";
  const [query, setQuery] = useState("");
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [listDismissed, setListDismissed] = useState(false);
  const [openSatchel, setOpenSatchel] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [pressed, setPressed] = useState(false);
  const [limit, setLimit] = useState(6);
  const [listBox, setListBox] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const guessed = useMemo(
    () => new Set(entries.flatMap((entry) => [entry.guess_id, entry.guess].filter((id): id is string => Boolean(id)))),
    [entries],
  );
  const matches = useMemo(() => matchEntries(list, query, matchMode), [list, matchMode, query]);
  const visible = matches.slice(0, limit);
  const comboOpen = !listDismissed && query.trim().length > 0 && matches.length > 0 && !openSatchel;

  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input || !comboOpen) return;
    const place = () => {
      const rect = input.getBoundingClientRect();
      const vv = window.visualViewport;
      const viewTop = vv?.offsetTop ?? 0;
      const viewBottom = viewTop + (vv?.height ?? window.innerHeight);
      const row = 48;
      const note = matches.length > 1 ? 36 : 8;
      const below = viewBottom - rect.bottom - 8;
      const above = rect.top - viewTop - 8;
      const openAbove = below < row + 8 && above > below;
      const space = Math.max(row, openAbove ? above : below);
      const fit = Math.max(1, Math.floor((space - note) / row));
      setLimit(fit);
      const shown = Math.min(matches.length, fit);
      const height = shown * row + (matches.length > shown ? 36 : 8);
      setListBox({
        top: openAbove ? Math.max(viewTop + 4, rect.top - height - 4) : rect.bottom + 4,
        left: rect.left,
        width: rect.width,
        maxHeight: space,
      });
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(document.documentElement);
    window.visualViewport?.addEventListener("resize", place);
    window.visualViewport?.addEventListener("scroll", place);
    return () => {
      observer.disconnect();
      window.visualViewport?.removeEventListener("resize", place);
      window.visualViewport?.removeEventListener("scroll", place);
    };
  }, [comboOpen, matches.length, query]);

  function pick(entry: ListEntry) {
    setPickedId(entry.id);
    setQuery(displayName(entry));
    setHighlight(0);
    setMessage(null);
    setListDismissed(true);
    setOpenSatchel(false);
  }

  function submit(source: "enter" | "guess") {
    const result = resolveGuess({ query, pickedId, matches, guessedIds: guessed, source, noun });
    if (!result.ok) {
      setMessage(result.message);
      if (result.code === "ambiguous") setListDismissed(false);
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

  const combo =
    comboOpen && listBox
      ? createPortal(
          <ul
            className="combo-list"
            id={listId}
            role="listbox"
            style={{
              ...sliceStyle("autocomplete-list", art["E1.autocomplete-list"]),
              position: "fixed",
              top: listBox.top,
              left: listBox.left,
              width: listBox.width,
              maxHeight: listBox.maxHeight,
              overflow: "hidden",
            }}
          >
            {visible.map((match, index) => {
              const guessedRow = guessed.has(match.entry.id);
              const name = displayName(match.entry);
              return (
                <li key={match.entry.id} id={`${listId}-${index}`} role="option" aria-selected={index === highlight} aria-disabled={guessedRow}>
                  <button
                    type="button"
                    className={index === highlight ? "combo-row active" : "combo-row"}
                    disabled={guessedRow}
                    onMouseEnter={() => setHighlight(index)}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => pick(match.entry)}
                  >
                    <span>{name}</span>
                    {guessedRow && <span className="already">already guessed</span>}
                  </button>
                </li>
              );
            })}
            {matches.length > visible.length && <li className="combo-more">Type more letters to narrow this list.</li>}
          </ul>,
          document.body,
        )
      : null;

  return (
    <div className="guess-bar">
      <div className="combo">
        <div className="field" style={sliceStyle("input-field", art["E1.input-field"])}>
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
        {combo}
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
      {openSatchel &&
        createPortal(
          <Satchel
            mode={mode}
            characters={characters}
            books={books}
            guessed={guessed}
            onClose={() => setOpenSatchel(false)}
            onPick={pick}
          />,
          document.body,
        )}
    </div>
  );
}

interface BookRow {
  key: string;
  kind: "testament" | "section" | "book";
  label: string;
  entry?: ListEntry;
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
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(6);
  const dialog = useRef<HTMLDivElement>(null);
  const listFrame = useRef<HTMLDivElement>(null);
  const sorted = useMemo(() => {
    const filtered = testament === "Both" ? characters : characters.filter((entry) => entry.testament === testament);
    const rows = query.trim() ? matchEntries(filtered, query, "character").map((match) => match.entry) : [...filtered];
    return rows.sort((a, b) => displayName(a).localeCompare(displayName(b)) || a.id.localeCompare(b.id));
  }, [characters, query, testament]);

  const bookRows = useMemo(() => flattenBooks(books), [books]);
  const rows: BookRow[] | ListEntry[] = mode === "books" ? bookRows : sorted;
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const slice = rows.slice(safePage * pageSize, safePage * pageSize + pageSize);

  useLayoutEffect(() => {
    const frame = listFrame.current;
    const dialogEl = dialog.current;
    if (!frame || !dialogEl) return;
    const measure = () => {
      const top = frame.getBoundingClientRect().top;
      const vv = window.visualViewport?.height ?? window.innerHeight;
      const pager = dialogEl.querySelector(".pager")?.getBoundingClientRect().height ?? 48;
      const space = Math.min(frame.clientHeight || vv, vv - top - pager - 8);
      setPageSize(Math.max(1, Math.floor(space / ROW)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(dialogEl);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setPage(0);
  }, [query, testament, mode]);

  useEffect(() => {
    dialog.current?.querySelector<HTMLElement>("input, button")?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function jump(letter: string) {
    const index = sorted.findIndex((entry) => displayName(entry).toLocaleUpperCase().charAt(0) >= letter);
    const target = index < 0 ? Math.max(0, sorted.length - 1) : index;
    setPage(Math.floor(target / pageSize));
  }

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
            <Alpha onJump={jump} />
          </>
        )}
        <div className="name-pages" ref={listFrame}>
          <div className="name-page">
            {mode === "books"
              ? (slice as BookRow[]).map((row) =>
                  row.kind === "book" && row.entry ? (
                    <NameButton key={row.key} entry={row.entry} guessed={guessed.has(row.entry.id)} onPick={onPick} />
                  ) : (
                    <p key={row.key} className={row.kind === "testament" ? "book-head" : "book-section"}>
                      {row.label}
                    </p>
                  ),
                )
              : (slice as ListEntry[]).map((entry) => (
                  <NameButton key={entry.id} entry={entry} guessed={guessed.has(entry.id)} onPick={onPick} />
                ))}
            {rows.length === 0 && <p className="empty-filter">No names start with that.</p>}
          </div>
        </div>
        <nav className="pager" aria-label="Satchel pages">
          <button type="button" disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>
            Previous
          </button>
          <span>
            {safePage + 1} of {pageCount}
          </span>
          <button type="button" disabled={safePage >= pageCount - 1} onClick={() => setPage(safePage + 1)}>
            Next
          </button>
        </nav>
      </div>
    </div>
  );
}

function flattenBooks(books: BookEntry[]): BookRow[] {
  const rows: BookRow[] = [];
  let testament = "";
  for (const section of SECTIONS) {
    const group = books.filter((book) => book.section === section).sort((a, b) => a.order - b.order);
    if (group.length === 0) continue;
    const heading = group[0].testament === "Old" ? "Old Testament" : "New Testament";
    if (heading !== testament) {
      testament = heading;
      rows.push({ key: `testament-${heading}`, kind: "testament", label: heading });
    }
    rows.push({ key: `section-${section}`, kind: "section", label: section });
    for (const book of group) rows.push({ key: book.id, kind: "book", label: book.name, entry: book });
  }
  return rows;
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
  const text = displayName(entry);
  return (
    <button type="button" className={guessed ? "name-row struck" : "name-row"} disabled={guessed} onClick={() => onPick(entry)}>
      <span>{text}</span>
      {guessed && <span className="already">already guessed</span>}
    </button>
  );
}
