import { useCallback, useEffect, useState, type CSSProperties } from "react";
import type { AuthUser, BookEntry, CharacterEntry, DayResponse, GameState, GuessEntry } from "../api/types";
import { ApiError, type BibdleApi, normalizeGame } from "../api/client";
import { art, type ArtId } from "../assets/manifest";
import { channelShare } from "../game/channel";
import { practiceOpening } from "../game/classic-prompt";
import { GAME_IDS, GAME_NAME, type GameId } from "../game/constants";
import { capFor, resultWords, shortRemaining } from "../game/meta";
import { afterGameNudge, nextGameLabel, reviewNudge, type DayGames } from "../game/nudge";
import { phaseFor } from "../game/phase";
import { practiceEntriesToSend } from "../game/practice-entries";
import { bumpTally, readSeen, rememberSeen } from "../game/seen";
import { BoxFace } from "../share/BoxRow";
import { colorForState, dayBoxes, resultForState, spokenResult, squareLabel } from "../share/model";
import { GuessList, PromptCard } from "../ui/board";
import { Composer } from "../ui/guess";
import { BackIcon, ChevronIcon, ClockIcon, HelpIcon, NextIcon, ShareIcon } from "../ui/icons";
import { Button, IconButton, Pips, ScrollArea, Segmented, Skeleton, StateMessage, cx } from "../ui/kit";
import { formatRemaining, useMedia, useNow } from "../ui/media";
import { HAPTIC, buzz } from "../ui/motion";
import { CardImage, gameCardModel, ShareBar, shareFor, useCard } from "../ui/result";
import { RevealFacts, RevealSheet } from "../ui/reveal";

type Phase = "play" | "reveal" | "review";

export function GameScreen({
  game,
  practice,
  api,
  characters,
  books,
  day,
  user,
  guildId,
  onBack,
  onOpen,
  onHelp,
  onDayCard,
  reloadDay,
}: {
  game: GameId;
  practice: boolean;
  api: BibdleApi;
  characters: CharacterEntry[];
  books: BookEntry[];
  day: DayResponse | null;
  user?: AuthUser;
  guildId?: string;
  onBack: () => void;
  onOpen: (game: GameId) => void;
  onHelp: () => void;
  onDayCard: () => void;
  reloadDay: () => void;
}) {
  const [deal, setDeal] = useState(0);
  const [state, setState] = useState<GameState | null>(null);
  const [phase, setPhase] = useState<Phase>("play");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [guessError, setGuessError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [fresh, setFresh] = useState(false);
  const [busy, setBusy] = useState(false);
  const [typing, setTyping] = useState(false);
  const roomy = useMedia("(min-width: 700px) and (min-height: 700px)");
  const loadPortrait = useCallback((url: string) => api.portrait(url), [api]);

  useEffect(() => {
    let cancel = false;
    setLoading(true);
    setError(null);
    setGuessError(null);
    setMissing(false);
    setFresh(false);
    setState(null);
    setTyping(false);
    (async () => {
      try {
        if (practice) {
          const next = await api.practiceNext(game, readSeen(game));
          if (cancel) return;
          setState(practiceOpening(next, game));
          setPhase("play");
        } else {
          const loaded = await api.game(game);
          if (cancel) return;
          setState(loaded);
          setPhase(phaseFor(loaded.status, false));
        }
      } catch (err) {
        if (cancel) return;
        if (err instanceof ApiError && err.code === "not_found") setMissing(true);
        else setError(err instanceof Error ? err.message : "The puzzle could not be loaded.");
      } finally {
        if (!cancel) setLoading(false);
      }
    })();
    return () => {
      cancel = true;
    };
  }, [api, game, practice, deal]);

  async function send(body: { guess_id?: string; answer?: string }) {
    if (!state || state.status === "finished" || busy) return;
    setGuessError(null);
    setBusy(true);
    try {
      let next: GameState;
      if (practice && state.practice_id) {
        const result = await api.practiceGuess(game, {
          practice_id: state.practice_id,
          entries: practiceEntriesToSend(state.entries),
          guess: body,
        });
        next = applyPractice(state, result);
      } else {
        next = await api.guess(game, { index: state.entries.length, ...body });
      }
      setState(next);
      if (next.status === "finished") {
        setPhase("reveal");
        setTyping(false);
        const color = colorForState(next);
        buzz(color === "red" ? HAPTIC.missed : HAPTIC.solved);
        if (practice && state.practice_id) {
          rememberSeen(game, state.practice_id);
          bumpTally(color !== "red");
        } else {
          reloadDay();
        }
      } else {
        buzz(HAPTIC.tap);
        // Keeps the home card's status and guess count in step.
        if (!practice) reloadDay();
      }
    } catch (err) {
      setGuessError(err instanceof Error ? err.message : "That guess was not accepted.");
      buzz(HAPTIC.wrong);
    } finally {
      setBusy(false);
    }
  }

  const finished = state?.status === "finished";
  const used = state?.entries.length ?? 0;
  const max = state?.max_guesses ?? capFor(game);
  const number = practice ? null : state?.puzzle_number ?? day?.puzzle_number ?? null;
  const strips = typing && phase === "play";

  let body;
  if (loading) {
    body = <BoardSkeleton />;
  } else if (missing) {
    body = <StateMessage mood="noPuzzle" title="No puzzle today" message="This game has no puzzle today. Its box stays gray." action={{ label: "Back to games", onClick: onBack }} />;
  } else if (!state) {
    body = (
      <StateMessage
        mood="error"
        title="Couldn't open the game"
        message={error ?? "Try again in a moment."}
        action={{ label: "Try again", onClick: () => setDeal((value) => value + 1) }}
      />
    );
  } else if (phase === "review") {
    body = (
      <ResultView
        state={state}
        practice={practice}
        api={api}
        characters={characters}
        books={books}
        day={day}
        user={user}
        guildId={guildId}
        fresh={fresh}
        onOpen={onOpen}
        onDayCard={onDayCard}
        onNextPuzzle={() => setDeal((value) => value + 1)}
      />
    );
  } else {
    body = (
      <div className="play" data-game={game}>
        <PromptCard state={state} />
        <GuessList
          game={game}
          entries={state.entries}
          characters={characters}
          books={books}
          compact={strips}
          allOpen={roomy}
          empty={<EmptyBoard game={game} />}
        />
        {game === "scripture-or-shakespeare" ? (
          <Choices busy={busy || finished} error={guessError} onAnswer={(answer) => void send({ answer })} />
        ) : (
          <Composer
            mode={game === "verse" ? "books" : "characters"}
            characters={characters}
            books={books}
            entries={state.entries}
            busy={busy || finished}
            error={guessError}
            onSubmit={(id) => void send({ guess_id: id })}
            onTyping={setTyping}
          />
        )}
      </div>
    );
  }

  const stageSub = practice ? "Practice" : number != null ? `No. ${number}` : "Today";

  return (
    <div className="game" data-game={game} data-testid={`game-${game}`} data-phase={phase} data-typing={strips || undefined}>
      <header className="stage">
        <div className="stage-art" aria-hidden="true">
          <picture>
            <source media="(min-width: 900px) and (min-height: 560px)" srcSet={art[`B3.${game}.landscape` as ArtId]} />
            <img src={art[`B3.${game}.portrait` as ArtId]} alt="" />
          </picture>
        </div>
        <div className="stage-bar">
          <IconButton kind="float" icon={<BackIcon />} label="Back to games" onClick={onBack} testId="back" />
          <div className="plate">
            <span className="plate-field" aria-hidden="true">
              <img className="plate-stall" src={art[`B2.station.${game}.portrait` as ArtId]} alt="" style={{ viewTransitionName: "stall" } as CSSProperties} />
            </span>
            <div className="plate-copy">
              <h1>{GAME_NAME[game]}</h1>
              <p className="plate-sub">
                <span className="num">{stageSub}</span>
                {state && !finished && (
                  <Pips
                    used={used}
                    max={max}
                    label={game === "scripture-or-shakespeare" ? `Round ${Math.min(used + 1, max)} of ${max}` : `${used} of ${max} guesses used`}
                  />
                )}
              </p>
            </div>
          </div>
          <IconButton kind="float" icon={<HelpIcon />} label="Help" onClick={onHelp} />
        </div>
      </header>
      <main className="table">{body}</main>
      {phase === "reveal" && state?.reveal && (
        <RevealSheet
          game={game}
          reveal={state.reveal}
          solved={colorForState(state) !== "red"}
          verdict={game === "emoji" ? resultForState(state) : resultWords(game, colorForState(state) ?? state.box, state.entries.length)}
          verdictLabel={game === "emoji" ? spokenResult(game, resultForState(state)) : undefined}
          loadPortrait={loadPortrait}
          onContinue={() => {
            setFresh(true);
            setPhase("review");
          }}
        />
      )}
    </div>
  );
}

function applyPractice(prev: GameState, result: Partial<GameState> & { entries: GuessEntry[]; status: GameState["status"] }): GameState {
  return normalizeGame(prev.game, {
    ...prev,
    ...result,
    game: prev.game,
    prompt: result.prompt ?? prev.prompt,
    hints_unlocked: result.hints_unlocked ?? prev.hints_unlocked,
    name_letters: "name_letters" in result ? result.name_letters : prev.name_letters,
    trivia: "trivia" in result ? result.trivia : prev.trivia,
    max_guesses: result.max_guesses ?? prev.max_guesses,
  });
}

function BoardSkeleton() {
  return (
    <div className="play play-loading" role="status" aria-label="Loading the puzzle">
      <div className="prompt">
        <Skeleton style={{ width: "46%", height: "1.2em" }} />
        <Skeleton style={{ width: "88%" }} />
        <Skeleton style={{ width: "64%" }} />
      </div>
      <div className="guesses guesses-empty" />
      <div className="composer">
        <div className="composer-row">
          <Skeleton style={{ width: "100%", height: 48, borderRadius: 14 }} />
        </div>
      </div>
    </div>
  );
}

const EMPTY_LINE: Record<GameId, string> = {
  classic: "Six guesses. Each one shows six tiles that compare your guess with the answer.",
  quote: "Six guesses. A hint arrives before your 2nd, 4th and 5th.",
  emoji: "Six guesses. Each wrong one shows another emoji.",
  verse: "Six guesses. Each one shows how close the book is, and which way to go.",
  "scripture-or-shakespeare": "Three passages. Each answer is final.",
};

/** Before the first guess: the sheep, and one line about how this game answers. */
function EmptyBoard({ game }: { game: GameId }) {
  return (
    <div className="empty-board">
      <img src={art["A6.thinking"]} alt="" width={640} height={640} />
      <p>{EMPTY_LINE[game]}</p>
    </div>
  );
}

function Choices({ busy, error, onAnswer }: { busy: boolean; error: string | null; onAnswer: (answer: "scripture" | "shakespeare") => void }) {
  return (
    <div className="composer">
      {error && (
        <p className="composer-note" role="alert">
          {error}
        </p>
      )}
      <div className="choices" role="group" aria-label="Your answer">
        <button type="button" className="choice" disabled={busy} onClick={() => onAnswer("scripture")}>
          <img src={art["B4.scripture"]} alt="" width={44} height={44} />
          <span>Scripture</span>
        </button>
        <button type="button" className="choice" disabled={busy} onClick={() => onAnswer("shakespeare")}>
          <img src={art["B4.shakespeare"]} alt="" width={44} height={44} />
          <span>Shakespeare</span>
        </button>
      </div>
    </div>
  );
}

const VIEWS = [
  { id: "card", label: "Card" },
  { id: "board", label: "Your guesses" },
] as const;

/** After a game: the result in words, the card, today's row, what to play next, and sharing at the bottom. */
function ResultView({
  state,
  practice,
  api,
  characters,
  books,
  day,
  user,
  guildId,
  fresh,
  onOpen,
  onDayCard,
  onNextPuzzle,
}: {
  state: GameState;
  practice: boolean;
  api: BibdleApi;
  characters: CharacterEntry[];
  books: BookEntry[];
  day: DayResponse | null;
  user?: AuthUser;
  guildId?: string;
  fresh: boolean;
  onOpen: (game: GameId) => void;
  onDayCard: () => void;
  onNextPuzzle: () => void;
}) {
  const game = state.game;
  const [view, setView] = useState<"card" | "board">("card");
  const model = gameCardModel(state, practice, user, day?.date_pt, day?.streak?.daily?.current);
  const card = useCard(model);
  const games: DayGames | null =
    !practice && day ? (Object.fromEntries(GAME_IDS.map((id) => [id, { status: id === game ? "finished" : day.games[id].status }])) as DayGames) : null;
  const after = games && fresh ? afterGameNudge(games, game) : null;
  const review = games && !fresh ? reviewNudge(games, game) : null;
  const next = after?.next ?? review?.next ?? null;
  const complete = games ? !next : false;
  const played = colorForState(state);
  const boxes = day
    ? dayBoxes({
        ...day.games,
        [game]: {
          ...day.games[game],
          status: "finished",
          guesses_used: state.entries.length,
          box: played ?? day.games[game].box,
        },
      })
    : [];
  const answer = state.reveal?.answer;
  const reference = state.reveal?.reference;

  return (
    <div className="result" data-testid="result">
      <div className="result-head">
        <BoxFace color={played ?? "gray"} size={44} />
        <div className="result-words">
          <h2 aria-label={game === "emoji" ? spokenResult(game, resultForState(state)) : undefined}>
            {game === "emoji" ? resultForState(state) : resultWords(game, played ?? state.box, state.entries.length)}
          </h2>
          {answer && game !== "scripture-or-shakespeare" && (
            <p className="result-answer">
              {answer}
              {reference ? ` · ${reference}` : ""}
            </p>
          )}
        </div>
      </div>
      <Segmented label="What to show" options={VIEWS} value={view} onChange={setView} />
      <div className="result-body">
        {view === "card" ? (
          <CardImage model={model} card={card} />
        ) : (
          <ScrollArea className="lookback" watch={state.entries.length} label="Your guesses" testId="lookback">
            <PromptCard state={state} />
            {state.reveal && (
              <section className="prompt answer-card" aria-label="The answer">
                {game !== "scripture-or-shakespeare" && <h3>{state.reveal.answer}</h3>}
                <RevealFacts reveal={state.reveal} />
              </section>
            )}
            {!(game === "scripture-or-shakespeare" && state.reveal?.rounds?.length) && (
              <GuessList game={game} entries={state.entries} characters={characters} books={books} compact={false} allOpen={false} flat />
            )}
          </ScrollArea>
        )}
      </div>
      {!practice && day && (
        <div className={cx("result-today", complete && "is-complete")}>
          <ol className="today-boxes" aria-label="Today's five games">
            {GAME_IDS.map((id, index) => (
              <li key={id}>
                <BoxFace
                  color={boxes[index] ?? "gray"}
                  size={28}
                  label={squareLabel(id, boxes[index], id === game ? state.entries.length : day.games[id]?.guesses_used, id === game ? resultForState(state) : undefined)}
                />
              </li>
            ))}
          </ol>
          {complete ? (
            <>
              <p className="result-line">{fresh ? "Row complete." : "All five done."}</p>
              <NextPuzzles iso={day.next_reset_at} />
            </>
          ) : (
            <p className="result-line">{after?.line ?? review?.line}</p>
          )}
        </div>
      )}
      {next && (
        <button type="button" className="next-stall" data-game={next} data-testid="next-game" onClick={() => onOpen(next)}>
          <span className="stall-field" aria-hidden="true">
            <img src={art[`B2.station.${next}.portrait` as ArtId]} alt="" />
          </span>
          <span className="next-label">{nextGameLabel(next)}</span>
          <ChevronIcon size={20} />
        </button>
      )}
      <ShareBar
        model={model}
        card={card}
        shareText={shareFor(state, practice)}
        channel={channelShare(practice, guildId)}
        api={api}
        lead={
          practice ? (
            <Button full icon={<NextIcon size={20} />} onClick={onNextPuzzle}>
              Next puzzle
            </Button>
          ) : complete ? (
            <Button full icon={<ShareIcon size={20} />} onClick={onDayCard}>
              Day card
            </Button>
          ) : undefined
        }
      />
    </div>
  );
}

function NextPuzzles({ iso }: { iso: string }) {
  const now = useNow();
  const left = formatRemaining(iso, now);
  return (
    <p className="result-clock" role="timer" aria-label={`${left.hours} hours ${left.minutes} minutes until new puzzles`}>
      <ClockIcon size={16} />
      <span className="num">{shortRemaining(left.hours, left.minutes, left.seconds)}</span>
    </p>
  );
}
