import { describe, expect, it } from "vitest";
import { GAME_IDS, type GameId } from "../src/game/constants";
import { afterGameNudge, hubNudge, nextGameLabel, playNextLabel, reviewNudge, type DayGames, type PlayStatus } from "../src/game/nudge";

function day(statuses: PlayStatus[]): DayGames {
  return Object.fromEntries(GAME_IDS.map((id, index) => [id, { status: statuses[index] }])) as DayGames;
}

const none = day(["not_started", "not_started", "not_started", "not_started", "not_started"]);
const some = day(["finished", "in_progress", "not_started", "finished", "not_started"]);
const all = day(["finished", "finished", "finished", "finished", "finished"]);

describe("finish-all-five nudges", () => {
  it("uses the three hub lines and highlights unplayed games, including one in progress", () => {
    expect(hubNudge(none)).toMatchObject({
      kind: "none",
      header: "Five puzzles today. Play them all for your best score.",
      next: "classic",
    });
    const mid = hubNudge(some);
    expect(mid.header).toBe("Keep going. Finish all five for your best score.");
    expect(mid.unplayed).toEqual(["quote", "emoji", "scripture-or-shakespeare"]);
    expect(mid.next).toBe("quote");
    expect(playNextLabel(mid.next!)).toBe("Play Quote next");
    expect(hubNudge(all)).toMatchObject({
      kind: "all",
      header: "All five done. Come back tomorrow for new puzzles.",
      next: null,
    });
  });

  it("points at the next unplayed game after this one, wrapping the row", () => {
    const afterVerse = afterGameNudge(some, "verse");
    expect(afterVerse).toMatchObject({ kind: "more", next: "scripture-or-shakespeare" });
    expect(afterVerse.line).toBe("Fill your row: finish the rest for your best score.");
    expect(nextGameLabel("scripture-or-shakespeare" as GameId)).toBe("Next: Scripture or Shakespeare");
    expect(afterGameNudge(some, "emoji").next).toBe("scripture-or-shakespeare");
    expect(afterGameNudge(day(["not_started", "finished", "finished", "finished", "finished"]), "verse").next).toBe("classic");
  });

  it("celebrates the fifth game and stays quiet on a finished review", () => {
    expect(afterGameNudge(all, "emoji")).toEqual({
      kind: "complete",
      line: "Row complete! That's your best possible day.",
      next: null,
    });
    expect(reviewNudge(some, "classic")).toMatchObject({
      kind: "more",
      line: "You still have games left today.",
      next: "quote",
    });
    expect(reviewNudge(all, "verse")).toEqual({ kind: "done", line: null, next: null });
  });
});
