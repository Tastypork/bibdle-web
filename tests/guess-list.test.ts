import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { BOOKS } from "../src/mock/books";
import { publicCharacters } from "../src/mock/characters";
import { project } from "../src/mock/engine";
import { puzzleById } from "../src/mock/puzzles";
import { CLASSIC_CATEGORIES, GuessList } from "../src/ui/board";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("guess list", () => {
  let root: Root | undefined;
  let host: HTMLDivElement | undefined;

  afterEach(() => {
    act(() => root?.unmount());
    host?.remove();
    root = undefined;
    host = undefined;
  });

  function render(game: "classic" | "verse", ids: string[], extra: { compact?: boolean; allOpen?: boolean } = {}): HTMLDivElement {
    const puzzle = puzzleById(game === "classic" ? "px-classic-01" : "px-verse-01");
    if (!puzzle) throw new Error("missing practice puzzle");
    const view = project(puzzle, ids.map((guess_id) => ({ guess_id })));
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root?.render(
        createElement(GuessList, {
          game,
          entries: view.entries,
          characters: publicCharacters(),
          books: BOOKS,
          compact: extra.compact ?? false,
          allOpen: extra.allOpen ?? false,
        }),
      );
    });
    return host;
  }

  const rows = (node: HTMLElement) => Array.from(node.querySelectorAll<HTMLElement>('[data-testid="guess-row"]'));

  it("lists Classic guesses newest first with only the newest open", () => {
    const node = render("classic", ["fig-lorem-hart", "fig-dolor-vale", "fig-sit-amet"]);
    const list = rows(node);
    expect(list.map((row) => row.querySelector(".guess-name")?.textContent)).toEqual(["Sit Amet", "Dolor Vale", "Lorem Hart"]);
    expect(list.map((row) => row.dataset.open)).toEqual(["true", "false", "false"]);
    expect(list.map((row) => row.querySelector(".guess-no")?.textContent)).toEqual(["3", "2", "1"]);
  });

  it("gives every Classic row six equal tiles, each named by its category", () => {
    const node = render("classic", ["fig-lorem-hart", "fig-dolor-vale"]);
    for (const row of rows(node)) {
      const columns = Array.from(row.querySelectorAll(".tile-col"));
      expect(columns).toHaveLength(6);
      expect(columns.map((col) => col.querySelector(".tile-cat")?.textContent)).toEqual([...CLASSIC_CATEGORIES]);
      expect(row.querySelectorAll(".chips .chip-tile")).toHaveLength(6);
      for (const tile of Array.from(row.querySelectorAll(".tile"))) {
        expect(tile.getAttribute("aria-label")).toMatch(/^(Testament|Book|Role|People|Era|Gender)\. /);
      }
    }
  });

  it("opens the tapped row and closes the one that was open", () => {
    const node = render("classic", ["fig-lorem-hart", "fig-dolor-vale"]);
    const [newest, older] = rows(node);
    act(() => older.querySelector<HTMLButtonElement>(".guess-head")?.click());
    expect(older.dataset.open).toBe("true");
    expect(newest.dataset.open).toBe("false");
    expect(older.querySelector(".guess-head")?.getAttribute("aria-expanded")).toBe("true");
  });

  it("closes every row while the keyboard is up and opens them all when there is room", () => {
    expect(rows(render("classic", ["fig-lorem-hart", "fig-dolor-vale"], { compact: true })).map((row) => row.dataset.open)).toEqual(["false", "false"]);
    act(() => root?.unmount());
    host?.remove();
    expect(rows(render("classic", ["fig-lorem-hart", "fig-dolor-vale"], { allOpen: true })).map((row) => row.dataset.open)).toEqual(["true", "true"]);
  });

  it("says how close a Verse guess was in words", () => {
    const node = render("verse", ["genesis"]);
    const [row] = rows(node);
    expect(row.querySelector(".guess-name")?.textContent).toBe("Genesis");
    expect(row.querySelector(".guess-words")?.textContent ?? "").toMatch(/Right book|Same section|Same Testament|Wrong Testament/);
  });
});
