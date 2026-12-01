import { describe, expect, it } from "vitest";
import { memoryStore, readSeen, rememberSeen, SEEN_LIMIT } from "../src/game/seen";

describe("seen list", () => {
  it("keeps the last 500 ids per game and does not mix games", () => {
    const storage = memoryStore();
    for (let i = 0; i < SEEN_LIMIT + 5; i += 1) rememberSeen("classic", `c-${i}`, storage);
    rememberSeen("verse", "v-1", storage);
    const classic = readSeen("classic", storage);
    expect(classic).toHaveLength(SEEN_LIMIT);
    expect(classic[0]).toBe("c-5");
    expect(classic.at(-1)).toBe(`c-${SEEN_LIMIT + 4}`);
    expect(readSeen("verse", storage)).toEqual(["v-1"]);
    expect(readSeen("quote", storage)).toEqual([]);
  });

  it("moves a repeat to the end", () => {
    const storage = memoryStore();
    rememberSeen("emoji", "a", storage);
    rememberSeen("emoji", "b", storage);
    rememberSeen("emoji", "a", storage);
    expect(readSeen("emoji", storage)).toEqual(["b", "a"]);
  });
});
