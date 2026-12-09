export interface ListEntry {
  id: string;
  name: string;
  same_name_label?: string;
  aliases?: string[];
}

export interface EntryMatch {
  entry: ListEntry;
  /** Set when a book query hit an alias rather than the book name. Character search never sets this. */
  matchedAlias?: string;
}

export type MatchMode = "character" | "book";

/**
 * Books ignore case, spaces, and periods (design section 6).
 * Character search does not use this: internal spaces have to count.
 */
export function normalizeGuessText(value: string): string {
  return value.toLowerCase().replace(/[.\s]/g, "");
}

/** Trim and ignore case. Internal spaces stay, so "mary m" is not "marym". */
export function normalizeNamePrefix(value: string): string {
  return value.trim().toLowerCase();
}

function stripPoolDecorations(name: string): string {
  let text = name.trim().replace(/\s+/g, " ");
  text = text.replace(/\s+\([^)]*\)\s*$/, "").trim();
  text = text.replace(
    /(?:,|\s+[—–-])?\s+(?:[1-3]\s+)?[A-Za-z][A-Za-z.]*(?:\s+[A-Za-z][A-Za-z.]*){0,3}\s+\d+:\d+(?:[-–]\d+)?\s*$/,
    "",
  ).trim();
  return text;
}

/**
 * The name the player sees. Labels, parenthetical aliases, and a trailing verse
 * are dropped. `joseph-of-nazareth` is Joseph the Carpenter when the list still
 * sends that row as Joseph.
 */
export function displayName(entry: { id: string; name: string }): string {
  const cleaned = stripPoolDecorations(entry.name);
  if (entry.id === "joseph-of-nazareth" && cleaned.toLowerCase() === "joseph") return "Joseph the Carpenter";
  return cleaned;
}

function byName(a: EntryMatch, b: EntryMatch): number {
  return displayName(a.entry).localeCompare(displayName(b.entry)) || a.entry.id.localeCompare(b.entry.id);
}

function characterMatches(entries: readonly ListEntry[], query: string): EntryMatch[] {
  const q = normalizeNamePrefix(query);
  if (!q) return [];
  const matches: EntryMatch[] = [];
  for (const entry of entries) {
    if (normalizeNamePrefix(displayName(entry)).startsWith(q)) matches.push({ entry });
  }
  return matches.sort(byName);
}

function bookMatches(entries: readonly ListEntry[], query: string): EntryMatch[] {
  const q = normalizeGuessText(query);
  if (!q) return [];
  const matches: EntryMatch[] = [];
  for (const entry of entries) {
    if (normalizeGuessText(entry.name).startsWith(q)) {
      matches.push({ entry });
      continue;
    }
    const alias = (entry.aliases ?? []).find((item) => normalizeGuessText(item).startsWith(q));
    if (alias) matches.push({ entry, matchedAlias: alias });
  }
  return matches.sort(byName);
}

/** Character search is a prefix of the display name. Book search is a prefix of the book name or an alias. */
export function matchEntries(entries: readonly ListEntry[], query: string, mode: MatchMode = "character"): EntryMatch[] {
  return mode === "book" ? bookMatches(entries, query) : characterMatches(entries, query);
}

/** Guess lists show the display name only. */
export function matchLabel(match: EntryMatch): string {
  return displayName(match.entry);
}

export type GuessReject = "empty" | "unknown" | "ambiguous" | "duplicate";

export interface ResolveInput {
  query: string;
  pickedId: string | null;
  matches: readonly EntryMatch[];
  guessedIds: ReadonlySet<string>;
  /** Enter submits only when exactly one entry matches. Guess can submit a prior pick. */
  source: "enter" | "guess";
  noun?: "name" | "book";
}

export type ResolveResult =
  | { ok: true; id: string }
  | { ok: false; code: GuessReject; message: string };

function reject(code: GuessReject, noun: "name" | "book"): ResolveResult {
  const messages: Record<GuessReject, string> = {
    empty: noun === "book" ? "Type a book, or open the satchel." : "Type a name, or open the satchel.",
    unknown: noun === "book" ? "That book isn't on the list." : "That name isn't on the list.",
    ambiguous: noun === "book" ? "Pick one book from the list." : "Pick one name from the list.",
    duplicate: noun === "book" ? "You already tried that book." : "You already tried that one.",
  };
  return { ok: false, code, message: messages[code] };
}

/**
 * A guess is always one picked list id.
 * Enter submits only when the text matches exactly one entry.
 * A row the player already picked submits from the Guess button.
 */
export function resolveGuess(input: ResolveInput): ResolveResult {
  const noun = input.noun ?? "name";
  const query = input.query.trim();

  if (input.pickedId && input.source === "guess") {
    if (input.guessedIds.has(input.pickedId)) return reject("duplicate", noun);
    return { ok: true, id: input.pickedId };
  }

  if (!query && !input.pickedId) return reject("empty", noun);

  if (input.matches.length === 1) {
    const id = input.matches[0].entry.id;
    if (input.guessedIds.has(id)) return reject("duplicate", noun);
    return { ok: true, id };
  }

  if (input.matches.length === 0) {
    if (input.pickedId && input.source === "enter") {
      if (input.guessedIds.has(input.pickedId)) return reject("duplicate", noun);
      return { ok: true, id: input.pickedId };
    }
    return query ? reject("unknown", noun) : reject("empty", noun);
  }

  return reject("ambiguous", noun);
}
