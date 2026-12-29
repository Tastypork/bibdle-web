import { describe, expect, it } from "vitest";
import { buildShareText, type GridCell } from "../src/share/model";

const row = (...cells: GridCell[]): GridCell[] => cells;

describe("share text", () => {
  it("prints Classic with the era arrow on every tile that is not green", () => {
    const text = buildShareText({
      practice: false,
      game: "classic",
      puzzleNumber: 42,
      box: "yellow",
      result: "3/6",
      rows: [
        row(
          { kind: "miss" },
          { kind: "partial" },
          { kind: "partial" },
          { kind: "miss" },
          { kind: "miss", arrow: "down" },
          { kind: "match" },
        ),
        row(
          { kind: "match" },
          { kind: "match" },
          { kind: "partial" },
          { kind: "match" },
          { kind: "partial", arrow: "up" },
          { kind: "match" },
        ),
        row({ kind: "match" }, { kind: "match" }, { kind: "match" }, { kind: "match" }, { kind: "match" }, { kind: "match" }),
      ],
    });
    expect(text).toBe(
      ["Bibdle #42 Classic 🟨 3/6", "⬛🟨🟨⬛⬇️🟩", "🟩🟩🟨🟩⬆️🟩", "🟩🟩🟩🟩🟩🟩", "<https://bibdle.jdoc.cc>"].join("\n"),
    );
  });

  it("prints Quote, Verse, Scripture or Shakespeare, a miss, a practice header, and the day row", () => {
    expect(
      buildShareText({
        practice: false,
        game: "quote",
        puzzleNumber: 42,
        box: "orange",
        result: "4/6",
        rows: [row({ kind: "miss" }), row({ kind: "miss" }), row({ kind: "miss" }), row({ kind: "match" })],
      }),
    ).toBe(["Bibdle #42 Quote 🟧 4/6", "⬛⬛⬛🟩", "<https://bibdle.jdoc.cc>"].join("\n"));

    expect(
      buildShareText({
        practice: false,
        game: "verse",
        puzzleNumber: 42,
        box: "yellow",
        result: "3/6",
        rows: [row({ kind: "miss", arrow: "down" }), row({ kind: "partial", arrow: "up" }), row({ kind: "match" })],
      }),
    ).toBe(["Bibdle #42 Verse 🟨 3/6", "⬛⬇️ 🟨⬆️ 🟩", "<https://bibdle.jdoc.cc>"].join("\n"));

    expect(
      buildShareText({
        practice: false,
        game: "verse",
        puzzleNumber: 42,
        box: "orange",
        result: "4/6",
        rows: [row({ kind: "white", arrow: "down" })],
      }),
    ).toContain("⬜⬇️");

    expect(
      buildShareText({
        practice: false,
        game: "scripture-or-shakespeare",
        puzzleNumber: 42,
        box: "yellow",
        result: "2/3",
        rows: [row({ kind: "right" }), row({ kind: "wrong" }), row({ kind: "right" })],
      }),
    ).toBe(["Bibdle #42 Scripture or Shakespeare 🟨 2/3", "🟩🟥🟩", "<https://bibdle.jdoc.cc>"].join("\n"));

    expect(
      buildShareText({
        practice: false,
        game: "classic",
        puzzleNumber: 42,
        box: "red",
        result: "X/6",
        rows: [row({ kind: "miss" }, { kind: "miss" }, { kind: "miss" }, { kind: "miss" }, { kind: "miss", arrow: "up" }, { kind: "miss" })],
      }),
    ).toContain("Bibdle #42 Classic 🟥 X/6");

    expect(
      buildShareText({
        practice: true,
        game: "classic",
        puzzleNumber: null,
        box: "yellow",
        result: "3/6",
        rows: [row({ kind: "match" }, { kind: "match" }, { kind: "match" }, { kind: "match" }, { kind: "match" }, { kind: "match" })],
      }).split("\n")[0],
    ).toBe("Bibdle Practice Classic 🟨 3/6");

    expect(
      buildShareText({
        practice: false,
        game: "emoji",
        puzzleNumber: 42,
        box: "green",
        result: "✓",
        rows: [row({ kind: "miss" }), row({ kind: "miss" }), row({ kind: "match" })],
      }),
    ).toBe(["Bibdle #42 Emoji 🟩 ✅", "⬛⬛🟩", "<https://bibdle.jdoc.cc>"].join("\n"));

    expect(
      buildShareText({
        practice: true,
        game: "emoji",
        puzzleNumber: null,
        box: "red",
        result: "✗",
        rows: [row({ kind: "miss" }), row({ kind: "miss" }), row({ kind: "miss" }), row({ kind: "miss" }), row({ kind: "miss" }), row({ kind: "miss" })],
      }),
    ).toBe(["Bibdle Practice Emoji 🟥 ❌", "⬛⬛⬛⬛⬛⬛", "<https://bibdle.jdoc.cc>"].join("\n"));

    expect(
      buildShareText({
        practice: false,
        game: "day",
        puzzleNumber: 42,
        boxes: ["yellow", "orange", "green", "yellow", null],
      }),
    ).toBe(["Bibdle #42", "🟨🟧🟩🟨⬛", "Classic · Quote · Emoji · Verse · Scripture or Shakespeare", "<https://bibdle.jdoc.cc>"].join("\n"));
  });
});
