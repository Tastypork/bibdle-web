import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import type { BoxColor, DayResponse, GameState, GuessEntry } from "../src/api/types";
import { guessScalePhrase, resultColor, scriptureScalePhrase } from "../src/game/result-color";
import { project } from "../src/mock/engine";
import { puzzleById } from "../src/mock/puzzles";
import { HomeScreen } from "../src/screens/Home";
import { layoutCard } from "../src/share/card";
import { dayBoxes, shareTextForDay, shareTextForGame, squareLabel } from "../src/share/model";
import { gameCardModel } from "../src/ui/result";
import { GuideBody } from "../src/ui/guide";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function quoteEntries(correct: boolean[]): GuessEntry[] {
  return correct.map((hit, index) => ({
    index,
    guess: `g${index}`,
    feedback: { type: "quote", correct: hit },
  }));
}

function roundEntries(correct: boolean[]): GuessEntry[] {
  return correct.map((hit, index) => ({
    index,
    guess: "scripture",
    feedback: { type: "scripture-or-shakespeare", correct: hit, source: "scripture" },
  }));
}

function finished(game: GameState["game"], entries: GuessEntry[], box?: BoxColor | null): GameState {
  return {
    game,
    puzzle_number: 12,
    status: "finished",
    prompt: { type: "none" },
    hints_unlocked: [],
    entries,
    max_guesses: game === "scripture-or-shakespeare" ? 3 : 6,
    box,
  };
}

function header(text: string): string {
  return text.split("\n")[0] ?? "";
}

describe("result colors", () => {
  it("paints a 1-6 solve from the guess count, and a miss red", () => {
    expect(resultColor({ game: "classic", solved: true, count: 1 })).toBe("green");
    expect(resultColor({ game: "quote", solved: true, count: 2 })).toBe("green");
    expect(resultColor({ game: "emoji", solved: true, count: 3 })).toBe("yellow");
    expect(resultColor({ game: "verse", solved: true, count: 4 })).toBe("yellow");
    expect(resultColor({ game: "classic", solved: true, count: 5 })).toBe("orange");
    expect(resultColor({ game: "quote", solved: true, count: 6 })).toBe("orange");
    expect(resultColor({ game: "emoji", solved: false, count: 6 })).toBe("red");
  });

  it("paints Scripture or Shakespeare from rounds right", () => {
    expect(resultColor({ game: "scripture-or-shakespeare", count: 3 })).toBe("green");
    expect(resultColor({ game: "scripture-or-shakespeare", count: 2 })).toBe("yellow");
    expect(resultColor({ game: "scripture-or-shakespeare", count: 1 })).toBe("orange");
    expect(resultColor({ game: "scripture-or-shakespeare", count: 0 })).toBe("red");
  });

  it("prefers a box the API already sent", () => {
    expect(resultColor({ game: "quote", box: "yellow", solved: true, count: 2 })).toBe("yellow");
    expect(resultColor({ game: "scripture-or-shakespeare", box: "red", count: 3 })).toBe("red");
    expect(resultColor({ game: "classic", box: "gray", solved: true, count: 1 })).toBe("green");
  });

  it("does not invent a color outside either scale", () => {
    expect(resultColor({ game: "classic", solved: true, count: 7 })).toBeNull();
    expect(resultColor({ game: "verse", solved: true })).toBeNull();
    expect(resultColor({ game: "scripture-or-shakespeare", count: 4 })).toBeNull();
    expect(resultColor({ game: "scripture-or-shakespeare" })).toBeNull();
  });

  it("names the help ranges from those same buckets", () => {
    expect(guessScalePhrase("green")).toBe("Solved on guess 1 or 2");
    expect(guessScalePhrase("yellow")).toBe("Solved on guess 3 or 4");
    expect(guessScalePhrase("orange")).toBe("Solved on guess 5 or 6");
    expect(guessScalePhrase("red")).toBe("Not solved");
    expect(scriptureScalePhrase("green")).toBe("3 right");
    expect(scriptureScalePhrase("yellow")).toBe("2 right");
    expect(scriptureScalePhrase("orange")).toBe("1 right");
    expect(scriptureScalePhrase("red")).toBe("None right");
    expect(squareLabel("quote", "green")).toBe("Quote: solved in 1 or 2 of 6");
    expect(squareLabel("quote", "yellow")).toBe("Quote: solved in 3 or 4 of 6");
    expect(squareLabel("emoji", "orange")).toBe("Emoji: solved in 5 or 6 of 6");
    expect(squareLabel("scripture-or-shakespeare", "orange")).toBe("Scripture or Shakespeare: 1 of 3 correct");
    expect(squareLabel("scripture-or-shakespeare", "red")).toBe("Scripture or Shakespeare: missed");
  });
});

describe("share text uses the result color", () => {
  it("colors a quote header from the guesses when the API sent no box", () => {
    expect(header(shareTextForGame(finished("quote", quoteEntries([true])), false))).toBe("Bibdle #12 Quote 🟩 1/6");
    expect(header(shareTextForGame(finished("quote", quoteEntries([false, true])), false))).toBe("Bibdle #12 Quote 🟩 2/6");
    expect(header(shareTextForGame(finished("quote", quoteEntries([false, false, true])), false))).toBe("Bibdle #12 Quote 🟨 3/6");
    expect(header(shareTextForGame(finished("quote", quoteEntries([false, false, false, true])), false))).toBe("Bibdle #12 Quote 🟨 4/6");
    expect(header(shareTextForGame(finished("quote", quoteEntries([false, false, false, false, true])), false))).toBe("Bibdle #12 Quote 🟧 5/6");
    expect(header(shareTextForGame(finished("quote", quoteEntries([false, false, false, false, false, true])), false))).toBe("Bibdle #12 Quote 🟧 6/6");
    expect(header(shareTextForGame(finished("quote", quoteEntries([false, false, false, false, false, false])), false))).toBe("Bibdle #12 Quote 🟥 X/6");
  });

  it("colors Scripture or Shakespeare from rounds right, and keeps an API box when one was sent", () => {
    expect(header(shareTextForGame(finished("scripture-or-shakespeare", roundEntries([true, true, true])), false))).toBe(
      "Bibdle #12 Scripture or Shakespeare 🟩 3/3",
    );
    expect(header(shareTextForGame(finished("scripture-or-shakespeare", roundEntries([true, false, true])), false))).toBe(
      "Bibdle #12 Scripture or Shakespeare 🟨 2/3",
    );
    expect(header(shareTextForGame(finished("scripture-or-shakespeare", roundEntries([false, true, false])), false))).toBe(
      "Bibdle #12 Scripture or Shakespeare 🟧 1/3",
    );
    expect(header(shareTextForGame(finished("scripture-or-shakespeare", roundEntries([false, false, false])), false))).toBe(
      "Bibdle #12 Scripture or Shakespeare 🟥 0/3",
    );
    expect(header(shareTextForGame(finished("quote", quoteEntries([false, true]), "yellow"), true))).toBe("Bibdle Practice Quote 🟨 2/6");
  });

  it("draws the result card box from the same color", () => {
    const model = gameCardModel(finished("quote", quoteEntries([false, true])), true);
    expect(model.box).toBe("green");
    expect(layoutCard(model).ops.find((op) => op.art === "box")?.box).toBe("green");
  });
});

describe("mock results use the same scale", () => {
  it("colors a quote solved in 2 green, in 4 yellow, and a miss red", () => {
    const puzzle = puzzleById("px-quote-01");
    if (!puzzle || puzzle.game !== "quote") throw new Error("missing practice quote");
    const wrong = ["fig-ipsum-wren", "fig-dolor-vale", "fig-sit-amet", "fig-nulla-blank", "fig-sample-north", "fig-sample-south"];
    expect(project(puzzle, [{ guess_id: "fig-ipsum-wren" }, { guess_id: "fig-lorem-hart" }]).box).toBe("green");
    expect(project(puzzle, [...wrong.slice(0, 3).map((guess_id) => ({ guess_id })), { guess_id: "fig-lorem-hart" }]).box).toBe("yellow");
    expect(project(puzzle, wrong.map((guess_id) => ({ guess_id }))).box).toBe("red");
  });

  it("colors Scripture or Shakespeare by rounds right", () => {
    const puzzle = puzzleById("px-sss-01");
    if (!puzzle || puzzle.game !== "scripture-or-shakespeare") throw new Error("missing practice scripture");
    const play = (...answers: Array<"scripture" | "shakespeare">) => project(puzzle, answers.map((answer) => ({ answer }))).box;
    expect(play("shakespeare", "scripture", "scripture")).toBe("green");
    expect(play("scripture", "scripture", "scripture")).toBe("yellow");
    expect(play("shakespeare", "shakespeare", "shakespeare")).toBe("orange");
    expect(play("scripture", "shakespeare", "shakespeare")).toBe("red");
  });
});

const day: DayResponse = {
  puzzle_number: 7,
  date_pt: "2026-12-08",
  next_reset_at: "2026-12-09T08:00:00.000Z",
  help_seen_at: "2026-12-01T00:00:00.000Z",
  games: {
    classic: { status: "finished", guesses_used: 2 },
    quote: { status: "finished", guesses_used: 2, box: "yellow" },
    emoji: { status: "finished", guesses_used: 5 },
    verse: { status: "finished", guesses_used: 6, box: "red" },
    "scripture-or-shakespeare": { status: "finished", box: "orange" },
  },
};

function faceColor(src: string | null | undefined): string {
  const found = src?.match(/box-(green|yellow|orange|red|gray)/);
  if (!found?.[1]) throw new Error(`no result color in ${src ?? ""}`);
  return found[1];
}

describe("today's row uses the result color", () => {
  let root: Root | undefined;
  let host: HTMLElement | undefined;

  afterEach(() => {
    act(() => root?.unmount());
    host?.remove();
    root = undefined;
    host = undefined;
  });

  function mount(node: ReturnType<typeof createElement>): HTMLElement {
    window.matchMedia = (query: string) =>
      ({
        matches: false,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
      }) as unknown as MediaQueryList;
    HTMLElement.prototype.scrollIntoView = () => {};
    HTMLElement.prototype.scrollTo = () => {};
    const next = document.createElement("div");
    document.body.appendChild(next);
    host = next;
    root = createRoot(next);
    act(() => root?.render(node));
    return next;
  }

  it("colors the hub squares, and the day share line, from the shared scale", () => {
    const boxes = dayBoxes(day.games);
    expect(boxes).toEqual(["green", "yellow", "orange", "red", "orange"]);
    expect(shareTextForDay(day.puzzle_number, boxes).split("\n")[1]).toBe("🟩🟨🟧🟥🟧");

    const view = mount(
      createElement(HomeScreen, {
        practice: false,
        day,
        tally: { played: 0, solved: 0 },
        focusGame: null,
        onPlay: () => {},
        onDayCard: () => {},
      }),
    );

    const faces = [...view.querySelectorAll(".today-boxes .box-face")].map((img) => faceColor(img.getAttribute("src")));
    expect(faces).toEqual(["green", "yellow", "orange", "red", "orange"]);
    expect(view.querySelector('[data-testid="card-classic"] .stall-end .box-face')?.getAttribute("src")).toMatch(/box-green/);
    expect(view.querySelector('[data-testid="card-quote"] .stall-end .box-face')?.getAttribute("src")).toMatch(/box-yellow/);
    expect(view.querySelector('[data-testid="card-emoji"] .stall-status')?.textContent).toBe("Solved in 5 guesses");
    expect(view.querySelector('[data-testid="card-scripture-or-shakespeare"] .stall-status')?.textContent).toBe("1 of 3 right");
  });

  it("shows the new ranges in the boxes guide", () => {
    const view = mount(createElement(GuideBody, { topic: "boxes", practice: false, onTopic: () => {} }));
    const text = view.textContent ?? "";
    expect(text).toContain("Solved on guess 1 or 2");
    expect(text).toContain("Solved on guess 3 or 4");
    expect(text).toContain("Solved on guess 5 or 6");
    expect(text).toContain("Scripture or Shakespeare: 3 right.");
    expect(text).toContain("Scripture or Shakespeare: 2 right.");
    expect(text).toContain("Scripture or Shakespeare: 1 right.");
    expect(text).toContain("Scripture or Shakespeare: none right.");
    expect(text).not.toContain("2 or 3");
    expect(text).not.toContain("1st guess");
    expect(text).not.toContain("no orange");
  });
});
