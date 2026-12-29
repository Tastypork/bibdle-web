import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import type { BoxColor, DayResponse, GameState, GuessEntry } from "../src/api/types";
import { cardStatus, resultWords } from "../src/game/meta";
import { emojiPoints, emojiScalePhrase, guessScalePhrase, resultColor, scriptureScalePhrase } from "../src/game/result-color";
import { project } from "../src/mock/engine";
import { puzzleById } from "../src/mock/puzzles";
import { HomeScreen } from "../src/screens/Home";
import { layoutCard } from "../src/share/card";
import { dayBoxes, resultForState, resultLabel, shareTextForDay, shareTextForGame, squareLabel } from "../src/share/model";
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

function emojiEntries(correct: boolean[]): GuessEntry[] {
  return correct.map((hit, index) => ({
    index,
    guess: `g${index}`,
    feedback: { type: "emoji", correct: hit },
  }));
}

function roundEntries(correct: boolean[]): GuessEntry[] {
  return correct.map((hit, index) => ({
    index,
    guess: "scripture",
    feedback: { type: "scripture-or-shakespeare", correct: hit, source: "scripture" },
  }));
}

function finished(game: GameState["game"], entries: GuessEntry[], box?: BoxColor | null, result?: string): GameState {
  return {
    game,
    puzzle_number: 12,
    status: "finished",
    prompt: { type: "none" },
    hints_unlocked: [],
    entries,
    max_guesses: game === "scripture-or-shakespeare" ? 3 : 6,
    box,
    result,
  };
}

function header(text: string): string {
  return text.split("\n")[0] ?? "";
}

const EMOJI_HELP = "Emoji is pass/fail: solve it within your 6 guesses for a green box (✓), or miss it for a red box (✗). Guess count does not change your box.";
const RANKING_NOTE =
  "Fewer guesses in Classic, Quote and Verse, solving Emoji, and more right answers in Scripture or Shakespeare rank you higher on your server's leaderboard.";

describe("result colors", () => {
  it("paints a 1-6 solve from the guess count, and a miss red", () => {
    expect(resultColor({ game: "classic", solved: true, count: 1 })).toBe("green");
    expect(resultColor({ game: "quote", solved: true, count: 2 })).toBe("green");
    expect(resultColor({ game: "verse", solved: true, count: 4 })).toBe("yellow");
    expect(resultColor({ game: "classic", solved: true, count: 5 })).toBe("orange");
    expect(resultColor({ game: "quote", solved: true, count: 6 })).toBe("orange");
    expect(resultColor({ game: "verse", solved: false, count: 6 })).toBe("red");
  });

  it("paints Emoji pass/fail: any solve is green, a miss is red, never yellow or orange", () => {
    expect(resultColor({ game: "emoji", solved: true, count: 1 })).toBe("green");
    expect(resultColor({ game: "emoji", solved: true, count: 3 })).toBe("green");
    expect(resultColor({ game: "emoji", solved: true, count: 6 })).toBe("green");
    expect(resultColor({ game: "emoji", solved: false, count: 6 })).toBe("red");
    expect(resultColor({ game: "emoji", solved: true, count: 1 })).not.toBe("yellow");
    expect(resultColor({ game: "emoji", solved: true, count: 6 })).not.toBe("orange");
    expect(emojiPoints(true)).toBe(3);
    expect(emojiPoints(false)).toBe(0);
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
    expect(resultColor({ game: "emoji", box: "green", solved: false, count: 6 })).toBe("green");
    expect(resultColor({ game: "emoji", box: "red", solved: true, count: 1 })).toBe("red");
    expect(resultColor({ game: "emoji", box: "gray", solved: true, count: 3 })).toBe("green");
  });

  it("does not invent a color outside either scale", () => {
    expect(resultColor({ game: "classic", solved: true, count: 7 })).toBeNull();
    expect(resultColor({ game: "verse", solved: true })).toBeNull();
    expect(resultColor({ game: "emoji" })).toBeNull();
    expect(resultColor({ game: "scripture-or-shakespeare", count: 4 })).toBeNull();
    expect(resultColor({ game: "scripture-or-shakespeare" })).toBeNull();
  });

  it("names the help ranges from those same buckets", () => {
    expect(guessScalePhrase("green")).toBe("Solved on guess 1 or 2");
    expect(guessScalePhrase("yellow")).toBe("Solved on guess 3 or 4");
    expect(guessScalePhrase("orange")).toBe("Solved on guess 5 or 6");
    expect(guessScalePhrase("red")).toBe("Not solved");
    expect(emojiScalePhrase("green")).toBe("Solved (✓)");
    expect(emojiScalePhrase("yellow")).toBe("—");
    expect(emojiScalePhrase("orange")).toBe("—");
    expect(emojiScalePhrase("red")).toBe("Not solved (✗)");
    expect(emojiScalePhrase("gray")).toBe("Not played");
    expect(scriptureScalePhrase("green")).toBe("3 right");
    expect(scriptureScalePhrase("yellow")).toBe("2 right");
    expect(scriptureScalePhrase("orange")).toBe("1 right");
    expect(scriptureScalePhrase("red")).toBe("None right");
    expect(squareLabel("quote", "green")).toBe("Quote: solved in 1 or 2 of 6");
    expect(squareLabel("quote", "yellow")).toBe("Quote: solved in 3 or 4 of 6");
    expect(squareLabel("emoji", "green")).toBe("Emoji: solved");
    expect(squareLabel("emoji", "red")).toBe("Emoji: missed");
    expect(squareLabel("scripture-or-shakespeare", "orange")).toBe("Scripture or Shakespeare: 1 of 3 correct");
    expect(squareLabel("scripture-or-shakespeare", "red")).toBe("Scripture or Shakespeare: missed");
  });
});

describe("Emoji result labels", () => {
  it("keeps N/6 while Emoji is open, then switches to ✓ or ✗", () => {
    expect(resultLabel("emoji", emojiEntries([false, false]), "in_progress")).toBe("2/6");
    expect(resultLabel("emoji", emojiEntries([true]), "finished")).toBe("✓");
    expect(resultLabel("emoji", emojiEntries([false, false, true]), "finished")).toBe("✓");
    expect(resultLabel("emoji", emojiEntries([false, false, false, false, false, true]), "finished")).toBe("✓");
    expect(resultLabel("emoji", emojiEntries([false, false, false, false, false, false]), "finished")).toBe("✗");
    expect(cardStatus("emoji", "in_progress", 2, undefined)).toBe("2/6");
    expect(resultWords("emoji", "green", 1)).toBe("✓");
    expect(resultWords("emoji", "green", 3)).toBe("✓");
    expect(resultWords("emoji", "green", 6)).toBe("✓");
    expect(resultWords("emoji", "red", 6)).toBe("✗");
  });

  it("prefers a server ✓ or ✗ and still reads a legacy N/6 or X/6", () => {
    expect(resultForState(finished("emoji", emojiEntries([false, false, true]), "green", "✓"))).toBe("✓");
    expect(resultForState(finished("emoji", emojiEntries([false, false, false, false, false, false]), "red", "✗"))).toBe("✗");
    expect(resultForState(finished("emoji", emojiEntries([false, true]), undefined, "2/6"))).toBe("✓");
    expect(resultForState(finished("emoji", emojiEntries([false, false, false, false, false, false]), undefined, "X/6"))).toBe("✗");
    expect(resultForState(finished("emoji", emojiEntries([false, false, true])))).toBe("✓");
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

  it("shares finished Emoji as ✅ or ❌ with the guess grid, never N/6", () => {
    const solved = shareTextForGame(finished("emoji", emojiEntries([false, false, true])), false);
    expect(solved).toBe(["Bibdle #12 Emoji 🟩 ✅", "⬛⬛🟩", "<https://bibdle.jdoc.cc>"].join("\n"));
    expect(solved).not.toMatch(/[1-6X]\/6/);
    const missed = shareTextForGame(finished("emoji", emojiEntries([false, false, false, false, false, false])), false);
    expect(missed).toBe(["Bibdle #12 Emoji 🟥 ❌", "⬛⬛⬛⬛⬛⬛", "<https://bibdle.jdoc.cc>"].join("\n"));
    expect(header(shareTextForGame({ ...finished("emoji", emojiEntries([true])), puzzle_number: 42 }, false))).toBe("Bibdle #42 Emoji 🟩 ✅");
    expect(header(shareTextForGame({ ...finished("emoji", emojiEntries([false, false, false, false, false, false])), puzzle_number: 42 }, false))).toBe(
      "Bibdle #42 Emoji 🟥 ❌",
    );
    expect(header(shareTextForGame(finished("emoji", emojiEntries([false, false, true])), true))).toBe("Bibdle Practice Emoji 🟩 ✅");
    expect(header(shareTextForGame(finished("emoji", emojiEntries([false, false, false, false, false, false])), true))).toBe("Bibdle Practice Emoji 🟥 ❌");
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

  it("draws a finished Emoji card with ✓ or ✗", () => {
    const solved = gameCardModel(finished("emoji", emojiEntries([false, false, true])), true);
    expect(solved.box).toBe("green");
    expect(solved.result).toBe("✓");
    expect(layoutCard(solved).ops.find((op) => op.art === "box")?.box).toBe("green");
    expect(layoutCard(solved).ops.some((op) => op.text?.includes("✓"))).toBe(true);
    expect(layoutCard(solved).ops.some((op) => /[1-6X]\/6/.test(op.text ?? ""))).toBe(false);
    const missed = gameCardModel(finished("emoji", emojiEntries([false, false, false, false, false, false])), false);
    expect(missed.box).toBe("red");
    expect(missed.result).toBe("✗");
    expect(layoutCard(missed).ops.some((op) => op.text?.includes("✗"))).toBe(true);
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

  it("marks practice Emoji solved on guess 1, 3, and 6 as green ✓ worth 3, and a miss as red ✗ worth 0", () => {
    const puzzle = puzzleById("px-emoji-01");
    if (!puzzle || puzzle.game !== "emoji") throw new Error("missing practice emoji");
    const wrong = ["fig-dolor-vale", "fig-ipsum-wren", "fig-sit-amet", "fig-nulla-blank", "fig-sample-north", "fig-sample-south"];
    const solveOn = (count: number) => project(puzzle, [...wrong.slice(0, count - 1).map((guess_id) => ({ guess_id })), { guess_id: "fig-lorem-hart" }]);
    for (const count of [1, 3, 6]) {
      const view = solveOn(count);
      expect(view.status).toBe("finished");
      expect(view.box).toBe("green");
      expect(view.result).toBe("✓");
      expect(emojiPoints(true)).toBe(3);
      expect(shareTextForGame(view, true).split("\n")[0]).toBe("Bibdle Practice Emoji 🟩 ✅");
    }
    const missed = project(
      puzzle,
      wrong.map((guess_id) => ({ guess_id })),
    );
    expect(missed.status).toBe("finished");
    expect(missed.box).toBe("red");
    expect(missed.result).toBe("✗");
    expect(emojiPoints(false)).toBe(0);
    expect(shareTextForGame(missed, true).split("\n")[0]).toBe("Bibdle Practice Emoji 🟥 ❌");
    const open = project(puzzle, [{ guess_id: "fig-dolor-vale" }, { guess_id: "fig-ipsum-wren" }]);
    expect(open.status).toBe("in_progress");
    expect(open.result).toBeUndefined();
    expect(resultLabel("emoji", open.entries, open.status)).toBe("2/6");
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
    expect(boxes).toEqual(["green", "yellow", "green", "red", "orange"]);
    expect(shareTextForDay(day.puzzle_number, boxes).split("\n")[1]).toBe("🟩🟨🟩🟥🟧");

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
    expect(faces).toEqual(["green", "yellow", "green", "red", "orange"]);
    expect(view.querySelector('[data-testid="card-classic"] .stall-end .box-face')?.getAttribute("src")).toMatch(/box-green/);
    expect(view.querySelector('[data-testid="card-quote"] .stall-end .box-face')?.getAttribute("src")).toMatch(/box-yellow/);
    expect(view.querySelector('[data-testid="card-emoji"] .stall-status')?.textContent).toBe("✓");
    expect(view.querySelector('[data-testid="card-emoji"] .stall-end .box-face')?.getAttribute("src")).toMatch(/box-green/);
    expect(view.querySelector('[data-testid="card-scripture-or-shakespeare"] .stall-status')?.textContent).toBe("1 of 3 right");
  });

  it("shows Emoji in progress as N/6 and a miss as ✗", () => {
    const view = mount(
      createElement(HomeScreen, {
        practice: false,
        day: {
          ...day,
          games: {
            ...day.games,
            emoji: { status: "in_progress", guesses_used: 2 },
            verse: { status: "finished", guesses_used: 6, box: "red" },
          },
        },
        tally: { played: 0, solved: 0 },
        focusGame: null,
        onPlay: () => {},
        onDayCard: () => {},
      }),
    );
    expect(view.querySelector('[data-testid="card-emoji"] .stall-status')?.textContent).toBe("2/6");

    act(() =>
      root?.render(
        createElement(HomeScreen, {
          practice: false,
          day: {
            ...day,
            games: {
              ...day.games,
              emoji: { status: "finished", guesses_used: 6, box: "red" },
            },
          },
          tally: { played: 0, solved: 0 },
          focusGame: null,
          onPlay: () => {},
          onDayCard: () => {},
        }),
      ),
    );
    expect(host?.querySelector('[data-testid="card-emoji"] .stall-status')?.textContent).toBe("✗");
    expect(host?.querySelector('[data-testid="card-emoji"] .stall-end .box-face')?.getAttribute("src")).toMatch(/box-red/);
  });

  it("shows the new ranges in the boxes guide", () => {
    const view = mount(createElement(GuideBody, { topic: "boxes", practice: false, onTopic: () => {} }));
    const text = view.textContent ?? "";
    expect(text).toContain("Solved on guess 1 or 2");
    expect(text).toContain("Solved on guess 3 or 4");
    expect(text).toContain("Solved on guess 5 or 6");
    expect(text).toContain("Solved (✓)");
    expect(text).toContain("Not solved (✗)");
    expect(text).toContain("—");
    expect(text).toContain("3 right");
    expect(text).toContain("2 right");
    expect(text).toContain("1 right");
    expect(text).toContain("None right");
    expect(text).toContain(RANKING_NOTE);
    expect(text).not.toContain("2 or 3");
    expect(text).not.toContain("1st guess");
    expect(text).not.toContain("no orange");
    expect(text).not.toMatch(/points|pts/i);
  });

  it("shows the Emoji pass/fail rule on the Emoji help tab", () => {
    const view = mount(createElement(GuideBody, { topic: "emoji", practice: false, onTopic: () => {} }));
    expect(view.textContent ?? "").toContain(EMOJI_HELP);
  });
});
