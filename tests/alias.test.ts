import { describe, expect, it } from "vitest";
import { displayName, matchEntries, matchLabel, normalizeGuessText, resolveGuess, type ListEntry } from "../src/game/alias";

const people: ListEntry[] = [
  { id: "mill", name: "Quilliam Mill", same_name_label: "son of the mill", aliases: ["Quillias"] },
  { id: "ink", name: "Quillias Ink", same_name_label: "the ink bearer", aliases: ["Quillias"] },
  { id: "letter", name: "Quilliam Parchment", same_name_label: "the letter writer", aliases: ["Quillias"] },
  { id: "hart", name: "Lorem Hart", aliases: ["Quillhart"] },
  { id: "gildor", name: "Gildor Moss", aliases: ["Gild"] },
  { id: "mary", name: "Mary Magdalene" },
  { id: "joseph", name: "Joseph", aliases: ["Zaph-sample"] },
  { id: "joseph-of-nazareth", name: "Joseph", same_name_label: "of Nazareth", aliases: ["Joseph the Carpenter"] },
  { id: "joseph-of-arimathea", name: "Joseph of Arimathea (Matthew 27:57)", aliases: [] },
];

describe("alias matching", () => {
  it("ignores case, spaces, and periods for a book prefix", () => {
    expect(normalizeGuessText(" 1. Sam ")).toBe("1sam");
    expect(
      matchEntries([{ id: "1-samuel", name: "1 Samuel", aliases: ["1 Sam", "I Samuel"] }], "1. Sam", "book").map((match) => match.entry.id),
    ).toEqual(["1-samuel"]);
    expect(matchEntries([{ id: "1-samuel", name: "1 Samuel", aliases: ["1 Sam"] }], "samuel", "book")).toEqual([]);
    expect(matchEntries([{ id: "psalms", name: "Psalms", aliases: ["Ps"] }], "ps", "book").map((match) => match.entry.id)).toEqual(["psalms"]);
  });

  it("matches a character only when the typed text is a prefix of the display name", () => {
    expect(matchEntries(people, "g").map((match) => match.entry.id)).toEqual(["gildor"]);
    expect(matchEntries(people, "mary m").map((match) => match.entry.id)).toEqual(["mary"]);
    expect(matchEntries(people, "  Quillias").map((match) => match.entry.id)).toEqual(["ink"]);
    expect(matchEntries(people, "quill").map((match) => match.entry.id)).toEqual(["mill", "letter", "ink"]);
    expect(matchEntries(people, "quillhart")).toEqual([]);
    expect(matchEntries(people, "son of the mill")).toEqual([]);
    expect(matchEntries(people, "zaph")).toEqual([]);
  });

  it("shows the display name only, and tells the two Josephs apart", () => {
    expect(displayName(people.find((entry) => entry.id === "joseph")!)).toBe("Joseph");
    expect(displayName(people.find((entry) => entry.id === "joseph-of-nazareth")!)).toBe("Joseph the Carpenter");
    expect(displayName(people.find((entry) => entry.id === "joseph-of-arimathea")!)).toBe("Joseph of Arimathea");
    const matches = matchEntries(people, "joseph");
    expect(matches.map((match) => matchLabel(match))).toEqual(["Joseph", "Joseph of Arimathea", "Joseph the Carpenter"]);
    expect(matchLabel(matches[0])).not.toContain("Zaph");
    expect(matchLabel(matches[2])).not.toContain("(");
  });

  it("enters only when exactly one entry matches", () => {
    const many = matchEntries(people, "joseph");
    expect(resolveGuess({ query: "joseph", pickedId: null, matches: many, guessedIds: new Set(), source: "enter" })).toMatchObject({
      ok: false,
      code: "ambiguous",
    });
    const one = matchEntries(people, "Joseph the Carpenter");
    expect(resolveGuess({ query: "Joseph the Carpenter", pickedId: null, matches: one, guessedIds: new Set(), source: "enter" })).toEqual({
      ok: true,
      id: "joseph-of-nazareth",
    });
  });

  it("submits a picked id from Guess even when the typed text is shared", () => {
    const many = matchEntries(people, "joseph");
    expect(resolveGuess({ query: "joseph", pickedId: "joseph", matches: many, guessedIds: new Set(), source: "guess" })).toEqual({
      ok: true,
      id: "joseph",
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
