import type { CSSProperties } from "react";
import type { BoxColor, DayResponse } from "../api/types";
import { art, type ArtId } from "../assets/manifest";
import landscape from "../assets/spec/b2-hub-landscape-layout.json";
import portraitLayout from "../assets/spec/b2-hub-portrait-layout.json";
import { GAME_IDS, GAME_NAME, type GameId } from "../game/constants";
import { hubNudge, playNextLabel, type DayGames } from "../game/nudge";
import { dayBoxes, squareLabel } from "../share/model";
import { BoxFace, BoxRow } from "../share/BoxRow";
import { Countdown, IconButton, TextButton, Wordmark } from "../ui/chrome";
import { usePortrait } from "../ui/media";

interface StationBox {
  x: number;
  y: number;
  w: number;
  h: number;
  highlight_x: number;
  highlight_y: number;
  tag_anchor: [number, number];
}

interface LayoutFile {
  size: [number, number];
  stations: Record<string, StationBox>;
  countdown_anchor: [number, number];
  guide: { x: number; y: number; h: number };
}

const layouts = { landscape, portrait: portraitLayout } as unknown as { landscape: LayoutFile; portrait: LayoutFile };

function pct(value: number, total: number): string {
  return `${(value / total) * 100}%`;
}

export function Hub({
  practice,
  day,
  tally,
  onPlay,
  onHelp,
  onDayCard,
}: {
  practice: boolean;
  day: DayResponse | null;
  tally: { played: number; solved: number };
  onPlay: (game: GameId) => void;
  onHelp: () => void;
  onDayCard: () => void;
}) {
  const portrait = usePortrait();
  const layout = layouts[portrait ? "portrait" : "landscape"];
  const [width, height] = layout.size;
  const orient = portrait ? "portrait" : "landscape";
  const games: DayGames | null = day
    ? (Object.fromEntries(GAME_IDS.map((id) => [id, { status: day.games[id].status }])) as DayGames)
    : null;
  const nudge = games ? hubNudge(games) : null;
  const boxes: (BoxColor | null)[] = day ? dayBoxes(day.games) : GAME_IDS.map(() => "gray");
  const anyFinished = day ? GAME_IDS.some((id) => day.games[id].status === "finished") : false;
  const guide =
    !practice && nudge?.kind === "all"
      ? art["A6.cheer"]
      : !practice && nudge && nudge.kind !== "all"
        ? art["A6.pointing"]
        : art["A6.waving"];

  return (
    <div className="hub-page" data-testid="hub">
      {practice && (
        <img
          className="practice-banner"
          src={portrait ? art["G3.portrait"] : art["G3.landscape"]}
          alt="Practice"
        />
      )}
      <div className="scene-slot">
        <div className="scene" style={{ aspectRatio: `${width} / ${height}` }}>
          <img className="scene-bg" src={orient === "portrait" ? art["B2.background.portrait"] : art["B2.background.landscape"]} alt="" />
          {GAME_IDS.map((id) => {
            const box = layout.stations[id];
            const status = day?.games[id];
            const highlight = Boolean(nudge && nudge.kind === "some" && status && status.status !== "finished");
            const hw = box.w + (box.x - box.highlight_x) * 2;
            const hh = box.h + (box.y - box.highlight_y) * 2;
            const label = stationLabel(id, status?.status ?? "not_started", status?.guesses_used, status?.box);
            return (
              <div key={id}>
                {highlight && (
                  <img
                    className="station-highlight"
                    alt=""
                    src={art[`B2.highlight.${id}.${orient}` as ArtId]}
                    style={{ left: pct(box.highlight_x, width), top: pct(box.highlight_y, height), width: pct(hw, width), height: pct(hh, height), zIndex: box.y }}
                  />
                )}
                <button
                  type="button"
                  className="station"
                  data-testid={`station-${id}`}
                  style={{ left: pct(box.x, width), top: pct(box.y, height), width: pct(box.w, width), height: pct(box.h, height), zIndex: box.y + 1 }}
                  onClick={() => onPlay(id)}
                  aria-label={label}
                >
                  <img src={art[`B2.station.${id}.${orient}` as ArtId]} alt="" />
                  <span
                    className="station-tag"
                    style={{ left: pct(box.tag_anchor[0] - box.x, box.w), top: pct(box.tag_anchor[1] - box.y, box.h) }}
                  >
                    <Tag id={id} status={status?.status ?? "not_started"} guesses={status?.guesses_used} box={status?.box} play={highlight} />
                  </span>
                </button>
              </div>
            );
          })}
          <img
            className="guide"
            src={guide}
            alt=""
            style={{ left: pct(layout.guide.x, width), top: pct(layout.guide.y, height), height: pct(layout.guide.h, height) }}
          />
          <div className="scene-top">
            <Wordmark height={portrait ? 36 : 48} />
            <IconButton icon={art["E4.help"]} label="Help" onClick={onHelp} />
          </div>
          {nudge && !portrait && <p className="nudge-sky">{nudge.header}</p>}
          {!practice && day && (
            <div className="scene-clock" style={{ left: pct(layout.countdown_anchor[0], width), top: pct(layout.countdown_anchor[1], height) } as CSSProperties}>
              <Countdown iso={day.next_reset_at} compact={portrait} />
            </div>
          )}
        </div>
      </div>
      <div className="action-bar">
        {nudge && portrait && <p className="nudge-line">{nudge.header}</p>}
        {practice && (
          <p className="tally">
            This session: {tally.played} played, {tally.solved} solved
          </p>
        )}
        {nudge?.kind === "some" && nudge.next && (
          <TextButton onClick={() => onPlay(nudge.next!)}>{playNextLabel(nudge.next)}</TextButton>
        )}
        {nudge?.kind === "all" && (
          <BoxRow boxes={boxes} gold guesses={GAME_IDS.map((id) => day?.games[id]?.guesses_used)} />
        )}
        {anyFinished && !practice && (
          <TextButton kind="secondary" onClick={onDayCard}>
            Day card
          </TextButton>
        )}
      </div>
    </div>
  );
}

function stationLabel(id: GameId, status: string, guesses?: number, box?: BoxColor): string {
  if (status === "finished") return squareLabel(id, box ?? "gray", guesses);
  if (status === "in_progress") return `${GAME_NAME[id]}, in progress, ${guesses ?? 0} guesses`;
  return `${GAME_NAME[id]}, not started`;
}

function Tag({
  id,
  status,
  guesses,
  box,
  play,
}: {
  id: GameId;
  status: string;
  guesses?: number;
  box?: BoxColor;
  play: boolean;
}) {
  if (status === "finished" && box) {
    return (
      <>
        <BoxFace color={box} size={36} />
        <span>{box}</span>
      </>
    );
  }
  if (status === "in_progress") {
    return (
      <>
        <img src={art["C2.inProgress"]} alt="" width={28} height={28} />
        <span>
          {guesses ?? 0}/{id === "scripture-or-shakespeare" ? 3 : 6}
        </span>
      </>
    );
  }
  return <span>{play ? "Play" : GAME_NAME[id] === "Scripture or Shakespeare" ? "S or S" : GAME_NAME[id]}</span>;
}
