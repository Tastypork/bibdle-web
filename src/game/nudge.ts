import { GAME_IDS, GAME_NAME, type GameId } from "./constants";

export type PlayStatus = "not_started" | "in_progress" | "finished";

export interface DayGameState {
  status: PlayStatus;
}

export type DayGames = Record<GameId, DayGameState>;

export interface HubNudge {
  kind: "none" | "some" | "all";
  header: string;
  next: GameId | null;
  unplayed: GameId[];
}

export interface AfterNudge {
  kind: "more" | "complete";
  line: string;
  next: GameId | null;
}

export interface ReviewNudge {
  kind: "more" | "done";
  line: string | null;
  next: GameId | null;
}

export function isUnplayed(state: DayGameState): boolean {
  return state.status !== "finished";
}

/** Next unfinished game. With `after`, scan forward in row order and wrap. */
export function nextUnplayed(games: DayGames, after?: GameId): GameId | null {
  if (!after) {
    return GAME_IDS.find((id) => isUnplayed(games[id])) ?? null;
  }
  const start = GAME_IDS.indexOf(after);
  for (let step = 1; step <= GAME_IDS.length; step += 1) {
    const id = GAME_IDS[(start + step) % GAME_IDS.length];
    if (isUnplayed(games[id])) return id;
  }
  return null;
}

export function hubNudge(games: DayGames): HubNudge {
  const unplayed = GAME_IDS.filter((id) => isUnplayed(games[id]));
  if (unplayed.length === GAME_IDS.length) {
    return {
      kind: "none",
      header: "Five puzzles today. Play them all for your best score.",
      next: unplayed[0] ?? null,
      unplayed,
    };
  }
  if (unplayed.length === 0) {
    return {
      kind: "all",
      header: "All five done. Come back tomorrow for new puzzles.",
      next: null,
      unplayed,
    };
  }
  return {
    kind: "some",
    header: "Keep going. Finish all five for your best score.",
    next: unplayed[0],
    unplayed,
  };
}

export function afterGameNudge(games: DayGames, justFinished: GameId): AfterNudge {
  const next = nextUnplayed(games, justFinished);
  if (!next) {
    return { kind: "complete", line: "Row complete! That's your best possible day.", next: null };
  }
  return { kind: "more", line: "Fill your row: finish the rest for your best score.", next };
}

export function reviewNudge(games: DayGames, current: GameId): ReviewNudge {
  const next = nextUnplayed(games, current);
  if (!next) return { kind: "done", line: null, next: null };
  return { kind: "more", line: "You still have games left today.", next };
}

export function playNextLabel(game: GameId): string {
  return `Play ${GAME_NAME[game]} next`;
}

export function nextGameLabel(game: GameId): string {
  return `Next: ${GAME_NAME[game]}`;
}
