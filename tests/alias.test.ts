import { describe, expect, it } from "vitest";
import { matchEntries, matchLabel, normalizeGuessText, resolveGuess, type ListEntry } from "../src/game/alias";

const people: ListEntry[] = [
  { id: "mill", name: "Quilliam Mill", same_name_label: "son of the mill", aliases: ["Quillias"] },
  { id: "ink", name: "Quillias Ink", same_name_label: "the ink bearer", aliases: ["Quillias"] },
  { id: "letter", name: "Quilliam Parchment", same_name_label: "the letter writer", aliases: ["Quillias"] },
  { id: "hart", name: "Lorem Hart", aliases: ["Quillhart"] },
];

describe("alias matching", () => {
  it("ignores case, spaces, and periods", () => {
    expect(normalizeGuessText(" 1. Sam ")).toBe("1sam");
    expect(matchEntries([{ id: "1-samuel", name: "1 Samuel", aliases: ["1 Sam", "I Samuel"] }], "1. Sam").map((match) => match.entry.id)).toEqual(["1-samuel"]);
  });

  it("lists every shared alias with the display name, label, and matched alias", () => {
    const matches = matchEntries(people, "quillias");
    expect(matches.map((match) => match.entry.id)).toEqual(["mill", "letter", "ink"]);
    expect(matchLabel(matches.find((match) => match.entry.id === "mill")!)).toBe("Quilliam Mill, son of the mill (also Quillias)");
    expect(matchLabel(matches.find((match) => match.entry.id === "ink")!)).toBe("Quillias Ink, the ink bearer");
  });

  it("enters only when exactly one entry matches", () => {
    const many = matchEntries(people, "quillias");
    expect(resolveGuess({ query: "quillias", pickedId: null, matches: many, guessedIds: new Set(), source: "enter" })).toMatchObject({
      ok: false,
      code: "ambiguous",
    });
    const one = matchEntries(people, "quillhart");
    expect(resolveGuess({ query: "Quillhart", pickedId: null, matches: one, guessedIds: new Set(), source: "enter" })).toEqual({
      ok: true,
      id: "hart",
    });
  });

  it("submits a picked id from Guess even when the typed text is shared", () => {
    const many = matchEntries(people, "quillias");
    expect(resolveGuess({ query: "quillias", pickedId: "letter", matches: many, guessedIds: new Set(), source: "guess" })).toEqual({
      ok: true,
      id: "letter",
    });
  });

  it("does not spend a guess on a duplicate or an unknown name", () => {
    const one = matchEntries(people, "lorem hart");
    expect(resolveGuess({ query: "lorem hart", pickedId: null, matches: one, guessedIds: new Set(["hart"]), source: "guess" }).ok).toBe(false);
    expect(resolveGuess({ query: "nobody", pickedId: null, matches: [], guessedIds: new Set(), source: "enter" })).toMatchObject({
      code: "unknown",
    });
  });
});
