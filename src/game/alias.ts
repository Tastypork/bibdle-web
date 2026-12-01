export interface ListEntry {
  id: string;
  name: string;
  same_name_label?: string;
  aliases?: string[];
}

export interface EntryMatch {
  entry: ListEntry;
  /** Set when the query hit an alias rather than the display name or label. */
  matchedAlias?: string;
}

/** Case, spaces, and periods are ignored. Other punctuation stays. */
export function normalizeGuessText(value: string): string {
  return value.toLowerCase().replace(/[.\s]/g, "");
}

export function matchEntries(entries: readonly ListEntry[], query: string): EntryMatch[] {
  const q = normalizeGuessText(query);
  if (!q) return [];
  const matches: EntryMatch[] = [];
  for (const entry of entries) {
    if (normalizeGuessText(entry.name).includes(q)) {
      matches.push({ entry });
      continue;
    }
    if (entry.same_name_label && normalizeGuessText(entry.same_name_label).includes(q)) {
      matches.push({ entry });
      continue;
    }
    const alias = (entry.aliases ?? []).find((item) => normalizeGuessText(item).includes(q));
    if (alias) matches.push({ entry, matchedAlias: alias });
  }
  return matches.sort((a, b) => a.entry.name.localeCompare(b.entry.name) || a.entry.id.localeCompare(b.entry.id));
}

/** "Judah Quill, son of the mill (also Judas)" */
export function matchLabel(match: EntryMatch): string {
  let text = match.entry.name;
  if (match.entry.same_name_label) text += `, ${match.entry.same_name_label}`;
  if (match.matchedAlias && normalizeGuessText(match.matchedAlias) !== normalizeGuessText(match.entry.name)) {
    text += ` (also ${match.matchedAlias})`;
  }
  return text;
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
 * A row the player already picked submits from the Guess button, and from Enter
 * once that pick is the only match or the text still belongs to that id.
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

  // Several matches. Enter must not submit. Highlighting a row is not a pick.
  return reject("ambiguous", noun);
}
