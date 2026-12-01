export const GAME_IDS = [
  "classic",
  "quote",
  "emoji",
  "verse",
  "scripture-or-shakespeare",
] as const;

export type GameId = (typeof GAME_IDS)[number];

export const GAME_NAME: Record<GameId, string> = {
  classic: "Classic",
  quote: "Quote",
  emoji: "Emoji",
  verse: "Verse",
  "scripture-or-shakespeare": "Scripture or Shakespeare",
};

export const GUESS_CAP = 6;
export const ROUND_CAP = 3;

export function isGameId(value: string): value is GameId {
  return (GAME_IDS as readonly string[]).includes(value);
}

export function gameNoun(game: GameId): "name" | "book" | "choice" {
  if (game === "verse") return "book";
  if (game === "scripture-or-shakespeare") return "choice";
  return "name";
}

export function usesSatchel(game: GameId): boolean {
  return game !== "scripture-or-shakespeare";
}

export function usesCharacters(game: GameId): boolean {
  return game === "classic" || game === "quote" || game === "emoji";
}
