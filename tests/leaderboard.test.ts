import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import type { BoardRow } from "../src/api/types";
import { BoardLine, rowBoxesSpoken, rowNote } from "../src/screens/Leaderboard";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const row = (over: Partial<BoardRow> = {}): BoardRow => ({
  rank: 2,
  player: { discord_user_id: "u1", display_name: "Mara Quill", avatar: null },
  boxes: ["green", "yellow", "gray", "gray", "gray"],
  in_progress: ["emoji"],
  streak: 12,
  ...over,
});

describe("leaderboard rows", () => {
  let root: Root | undefined;
  let host: HTMLElement | undefined;

  afterEach(() => {
    act(() => root?.unmount());
    host?.remove();
    root = undefined;
    host = undefined;
  });

  it("describes today's progress without points", () => {
    expect(rowNote(row(), "today")).toBe("2 of 5 done");
    expect(rowNote(row({ boxes: ["green", "green", "yellow", "orange", "red"], in_progress: [] }), "today")).toBe("All five done");
    expect(rowNote(row({ boxes: ["gray", "gray", "gray", "gray", "gray"], in_progress: ["classic"] }), "today")).toBe("Playing now");
    expect(rowNote(row({ boxes: ["gray", "gray", "gray", "gray", "gray"], in_progress: [] }), "today")).toBe("Not played today");
  });

  it("describes a longer period by days played", () => {
    expect(rowNote(row({ days_played: 5, days_in_period: 7 }), "week")).toBe("5 of 7 days");
    expect(rowNote(row({ days_played: 1 }), "all")).toBe("1 day");
    expect(rowNote(row({ days_played: 40 }), "all")).toBe("40 days");
  });

  it("speaks the five boxes in game order", () => {
    expect(rowBoxesSpoken(row())).toBe("Classic: green. Quote: yellow. Emoji: in progress. Verse: not played. Scripture or Shakespeare: not played");
  });

  it("draws rank, name, streak badge and five boxes, and marks the player's own row", () => {
    host = document.createElement("ol");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => root?.render(createElement(BoardLine, { row: row(), period: "today", me: true })));
    const line = host.querySelector<HTMLElement>('[data-testid="board-row"]');
    expect(line?.dataset.rank).toBe("2");
    expect(line?.getAttribute("aria-current")).toBe("true");
    expect(line?.querySelector(".board-name")?.textContent).toBe("Mara Quill");
    expect(line?.querySelector(".board-you")?.textContent).toBe("You");
    expect(line?.querySelector(".streak-badge")?.textContent).toContain("12");
    expect(line?.querySelectorAll(".board-boxes .box-face")).toHaveLength(5);
    expect(line?.textContent ?? "").not.toMatch(/points|pts/i);
  });

  it("leaves the streak badge off when there is no streak", () => {
    host = document.createElement("ol");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => root?.render(createElement(BoardLine, { row: row({ streak: 0 }), period: "today", me: false })));
    expect(host.querySelector(".streak-badge")).toBeNull();
    expect(host.querySelector(".board-you")).toBeNull();
  });
});
