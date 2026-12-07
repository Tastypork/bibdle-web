/** A prior practice entry as the real API returns it and accepts it again. */
export interface PracticeReplayEntry {
  index: number;
  guess?: string;
  guess_id?: string;
  answer?: string;
}

/**
 * Entries for the next POST /api/practice/:game/guess.
 * The server's `guess` field (a guess-list id, or scripture/shakespeare)
 * has to go back. guess_id and answer are included when we still have them.
 */
export function practiceEntriesToSend(
  entries: readonly { index: number; guess?: string; guess_id?: string; answer?: string }[],
): PracticeReplayEntry[] {
  return entries.map((entry) => {
    const guess = entry.guess || entry.guess_id || entry.answer;
    const wire: PracticeReplayEntry = { index: entry.index };
    if (guess) wire.guess = guess;
    if (entry.guess_id) wire.guess_id = entry.guess_id;
    if (entry.answer) wire.answer = entry.answer;
    return wire;
  });
}

export function guessLabel(
  guess: string,
  characters: readonly { id: string; name: string; same_name_label?: string }[],
  books: readonly { id: string; name: string }[],
): string {
  if (guess === "scripture") return "Scripture";
  if (guess === "shakespeare") return "Shakespeare";
  const person = characters.find((item) => item.id === guess);
  if (person) return person.same_name_label ? `${person.name}, ${person.same_name_label}` : person.name;
  const book = books.find((item) => item.id === guess);
  if (book) return book.name;
  return guess;
}
