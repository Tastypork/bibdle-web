import type { CSSProperties } from "react";
import type { BoxColor, DayResponse } from "../api/types";
import { art, type ArtId } from "../assets/manifest";
import { GAME_IDS, GAME_NAME, type GameId } from "../game/constants";
import { cardStatus, shortDate, shortRemaining } from "../game/meta";
import { hubNudge, type DayGames } from "../game/nudge";
import { dayBoxes, resolveDayBox, squareLabel } from "../share/model";
import { BoxFace } from "../share/BoxRow";
import { ChevronIcon, ClockIcon, ShareIcon } from "../ui/icons";
import { Button, IconButton, Skeleton, cx } from "../ui/kit";
import { formatRemaining, useNow } from "../ui/media";
import { useCountUp } from "../ui/motion";
import { Wordmark } from "../ui/shell";

export function HomeScreen({
  practice,
  day,
  tally,
  focusGame,
  onPlay,
  onDayCard,
}: {
  practice: boolean;
  day: DayResponse | null;
  tally: { played: number; solved: number };
  /** The game the player last opened. Its stall is the one that travels in the screen change. */
  focusGame: GameId | null;
  onPlay: (game: GameId) => void;
  onDayCard: () => void;
}) {
  const games: DayGames | null = day ? (Object.fromEntries(GAME_IDS.map((id) => [id, { status: day.games[id].status }])) as DayGames) : null;
  const nudge = games ? hubNudge(games) : null;
  const boxes: (BoxColor | null)[] = day ? dayBoxes(day.games) : GAME_IDS.map(() => "gray");
  const anyFinished = day ? GAME_IDS.some((id) => day.games[id].status === "finished") : false;
  const allDone = nudge?.kind === "all";
  const streak = day?.streak?.daily?.current ?? 0;
  const guide = practice ? art["A6.idle"] : allDone ? art["A6.cheer"] : anyFinished ? art["A6.pointing"] : art["A6.waving"];
  const line = practice
    ? "Practice as much as you like. Nothing is saved here."
    : nudge
      ? nudge.header
      : "Getting today's puzzles ready.";

  return (
    <div className={cx("home", allDone && "home-done")} data-testid="home">
      <header className="meadow">
        <div className="meadow-top">
          <Wordmark height={40} />
          {!practice && (
            <div className="meadow-stats">
              {streak >= 1 && <StreakChip streak={streak} />}
              {day && <Countdown iso={day.next_reset_at} />}
            </div>
          )}
          {practice && <span className="stat stat-practice display">Practice</span>}
        </div>
        <div className="meadow-floor">
          <div className="bubble" data-testid="home-line">
            <p>{line}</p>
            {allDone && (
              <Button size="sm" onClick={onDayCard} icon={<ShareIcon size={18} />}>
                Day card
              </Button>
            )}
          </div>
          <img className="meadow-guide" src={guide} alt="" width={640} height={640} />
        </div>
      </header>

      <section className="today" aria-label={practice ? "Practice" : "Today"}>
        {practice ? (
          <>
            <div className="today-title">
              <h1>Practice</h1>
              <p className="today-date">Past daily puzzles</p>
            </div>
            <p className="tally num" data-testid="tally">
              {tally.played} played, {tally.solved} solved
            </p>
          </>
        ) : (
          <>
            <div className="today-title">
              <h1 className="num">{day?.puzzle_number != null ? `No. ${day.puzzle_number}` : "Today"}</h1>
              <p className="today-date">{day ? shortDate(day.date_pt) : <Skeleton style={{ width: 72 }} />}</p>
            </div>
            <ol className="today-boxes" aria-label="Today's five games">
              {GAME_IDS.map((id, index) => (
                <li key={id}>
                  <BoxFace color={boxes[index] ?? "gray"} size={28} label={squareLabel(id, boxes[index], day?.games[id]?.guesses_used)} />
                </li>
              ))}
            </ol>
            {anyFinished && !allDone && <IconButton icon={<ShareIcon size={20} />} label="Day card" onClick={onDayCard} />}
          </>
        )}
      </section>

      <ul className="stalls" aria-label="Games">
        {GAME_IDS.map((id) => {
          const state = day?.games[id];
          const next = !practice && nudge?.next === id && nudge.kind !== "all";
          return (
            <li key={id}>
              <GameCard
                id={id}
                practice={practice}
                loading={!practice && !day}
                status={state?.status ?? "not_started"}
                guesses={state?.guesses_used}
                box={state?.box}
                available={state?.available !== false}
                next={next}
                carry={focusGame === id}
                onPlay={() => onPlay(id)}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function StreakChip({ streak }: { streak: number }) {
  const shown = useCountUp(streak);
  return (
    <span className="stat stat-streak" role="img" aria-label={`${streak} day streak`} data-testid="home-streak">
      <img src={art["D4.flame"]} alt="" width={22} height={22} />
      <span className="num display">{shown}</span>
    </span>
  );
}

function Countdown({ iso }: { iso: string }) {
  const now = useNow();
  const left = formatRemaining(iso, now);
  return (
    <span className="stat stat-clock" role="timer" aria-label={`${left.hours} hours ${left.minutes} minutes until new puzzles`} data-testid="home-countdown">
      <ClockIcon size={16} />
      <span className="num">{shortRemaining(left.hours, left.minutes, left.seconds)}</span>
    </span>
  );
}

function GameCard({
  id,
  practice,
  loading,
  status,
  guesses,
  box,
  available,
  next,
  carry,
  onPlay,
}: {
  id: GameId;
  practice: boolean;
  loading: boolean;
  status: "not_started" | "in_progress" | "finished";
  guesses?: number;
  box?: BoxColor;
  available: boolean;
  next: boolean;
  carry: boolean;
  onPlay: () => void;
}) {
  const finished = status === "finished";
  const shown = resolveDayBox(id, { status, box, guesses_used: guesses });
  const words = cardStatus(id, status, guesses, shown ?? undefined, available);
  const spoken = finished ? squareLabel(id, shown ?? "gray", guesses) : `${GAME_NAME[id]}. ${words}`;
  const action = status === "in_progress" ? "Resume" : "Play";
  return (
    <button
      type="button"
      className={cx("stall", next && "stall-next", finished && "stall-finished")}
      data-game={id}
      data-testid={`card-${id}`}
      data-status={status}
      aria-label={finished ? `${spoken}. Look back` : `${spoken}. ${action}`}
      disabled={!available}
      onClick={onPlay}
    >
      <span className="stall-field" aria-hidden="true">
        <img
          src={art[`B2.station.${id}.portrait` as ArtId]}
          alt=""
          style={carry ? ({ viewTransitionName: "stall" } as CSSProperties) : undefined}
        />
      </span>
      <span className="stall-copy">
        <span className="stall-name">{GAME_NAME[id]}</span>
        <span className="stall-status">{loading ? <Skeleton style={{ width: "70%" }} /> : words}</span>
      </span>
      <span className="stall-end" aria-hidden="true">
        {finished && shown ? (
          <>
            <BoxFace color={shown} size={40} />
            <ChevronIcon size={18} />
          </>
        ) : available ? (
          <span className={cx("stall-go", (next || practice) && "stall-go-primary")}>{action}</span>
        ) : null}
      </span>
    </button>
  );
}
