import { useEffect, useMemo, useRef, useState } from "react";
import type { BibdleApi } from "../api/client";
import type { BoardPeriod, BoardResponse, BoardRow } from "../api/types";
import { art } from "../assets/manifest";
import { GAME_IDS, GAME_NAME } from "../game/constants";
import { BoxFace } from "../share/BoxRow";
import { Avatar, ScrollArea, Segmented, Skeleton, StateMessage, cx } from "../ui/kit";
import { ScreenTitle } from "../ui/shell";

const PERIODS: readonly { id: BoardPeriod; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "week", label: "Week" },
  { id: "month", label: "Month" },
  { id: "all", label: "All time" },
];

type Load = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: BoardResponse };

/** What a row says under the name. Points are never shown, because the server never sends them. */
export function rowNote(row: BoardRow, period: BoardPeriod): string {
  if (period !== "today" && typeof row.days_played === "number") {
    const total = row.days_in_period;
    if (typeof total === "number" && total > 0) return `${row.days_played} of ${total} days`;
    return row.days_played === 1 ? "1 day" : `${row.days_played} days`;
  }
  const done = row.boxes.filter((box) => box !== "gray").length;
  if (row.in_progress.length > 0 && done === 0) return "Playing now";
  if (done === 0) return "Not played today";
  return done === GAME_IDS.length ? "All five done" : `${done} of 5 done`;
}

/** The spoken form of a row's five boxes, in game order. */
export function rowBoxesSpoken(row: BoardRow): string {
  return GAME_IDS.map((id, index) => {
    const box = row.boxes[index] ?? "gray";
    if (box === "gray") return `${GAME_NAME[id]}: ${row.in_progress.includes(id) ? "in progress" : "not played"}`;
    return `${GAME_NAME[id]}: ${box}`;
  }).join(". ");
}

export function BoardLine({ row, period, me, pinned = false }: { row: BoardRow; period: BoardPeriod; me: boolean; pinned?: boolean }) {
  return (
    <li className={cx("board-row", me && "is-me", pinned && "is-pinned")} data-testid={pinned ? "board-me" : "board-row"} data-rank={row.rank} aria-current={me ? "true" : undefined}>
      <span className="board-rank num" aria-label={`Rank ${row.rank}`}>
        {row.rank}
      </span>
      <Avatar src={row.player.avatar} name={row.player.display_name} size={40} streak={row.streak} />
      <span className="board-who">
        <span className="board-name">{row.player.display_name}</span>
        <span className="board-note">
          {me && <span className="board-you">You</span>}
          {rowNote(row, period)}
        </span>
      </span>
      <span className="board-boxes" role="img" aria-label={rowBoxesSpoken(row)}>
        {GAME_IDS.map((id, index) => {
          const box = row.boxes[index] ?? "gray";
          if (box === "gray" && row.in_progress.includes(id)) return <img key={id} className="box-face" src={art["C2.inProgress"]} width={22} height={22} alt="" />;
          return <BoxFace key={id} color={box} size={22} />;
        })}
      </span>
    </li>
  );
}

const LOADING: Load = { status: "loading" };

export function LeaderboardScreen({ api, userId }: { api: BibdleApi; userId?: string }) {
  const [period, setPeriod] = useState<BoardPeriod>("today");
  const [loads, setLoads] = useState<Partial<Record<BoardPeriod, Load>>>({});
  const [attempt, setAttempt] = useState(0);
  const [meHidden, setMeHidden] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const load = loads[period] ?? LOADING;

  useEffect(() => {
    let cancel = false;
    setLoads((prev) => (prev[period]?.status === "ready" ? prev : { ...prev, [period]: { status: "loading" } }));
    api
      .board(period)
      .then((data) => {
        if (!cancel) setLoads((prev) => ({ ...prev, [period]: { status: "ready", data } }));
      })
      .catch((error: unknown) => {
        if (!cancel) setLoads((prev) => ({ ...prev, [period]: { status: "error", message: error instanceof Error ? error.message : "The board could not be loaded." } }));
      });
    return () => {
      cancel = true;
    };
  }, [api, period, attempt]);

  const rows = useMemo(() => (load.status === "ready" ? load.data.rows : []), [load]);
  const mine = userId ? rows.find((row) => row.player.discord_user_id === userId) : undefined;

  useEffect(() => {
    const root = scroller.current;
    const target = root?.querySelector<HTMLElement>(".board-row.is-me");
    if (!root || !target || typeof IntersectionObserver === "undefined") {
      setMeHidden(false);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setMeHidden(!entry.isIntersecting), { root, threshold: 0.6 });
    observer.observe(target);
    return () => observer.disconnect();
  }, [rows, mine]);

  return (
    <div className="tab-screen board" data-testid="leaderboard">
      <ScreenTitle title="Leaderboard">
        <Segmented label="Period" options={PERIODS} value={period} onChange={setPeriod} />
      </ScreenTitle>
      {load.status === "loading" && (
        <ul className="board-list board-loading" role="status" aria-label="Loading the board">
          {Array.from({ length: 6 }, (_, index) => (
            <li key={index} className="board-row">
              <Skeleton style={{ width: 16 }} />
              <Skeleton style={{ width: 40, height: 40, borderRadius: "50%" }} />
              <span className="board-who">
                <Skeleton style={{ width: `${62 - index * 5}%` }} />
                <Skeleton style={{ width: "34%", height: "0.7em" }} />
              </span>
              <Skeleton style={{ width: 118, height: 22 }} />
            </li>
          ))}
        </ul>
      )}
      {load.status === "error" && (
        <StateMessage mood="error" title="The board didn't load" message={load.message} action={{ label: "Try again", onClick: () => setAttempt((value) => value + 1) }} compact />
      )}
      {load.status === "ready" && rows.length === 0 && (
        <StateMessage
          mood="empty"
          title={period === "today" ? "No one has finished a game yet" : "Nothing here yet"}
          message={period === "today" ? "Finish a game today and you'll be first on the board." : "Finish a game and this board starts filling in."}
          compact
        />
      )}
      {load.status === "ready" && rows.length > 0 && (
        <>
          <ScrollArea className="board-scroll" innerRef={scroller} watch={`${period}:${rows.length}`} label="Players" testId="board-scroll">
            <ol className="board-list">
              {rows.map((row) => (
                <BoardLine key={row.player.discord_user_id} row={row} period={period} me={row.player.discord_user_id === userId} />
              ))}
            </ol>
          </ScrollArea>
          {mine && meHidden && (
            <ol className="board-list board-pin" aria-label="Your place">
              <BoardLine row={mine} period={period} me pinned />
            </ol>
          )}
        </>
      )}
    </div>
  );
}
