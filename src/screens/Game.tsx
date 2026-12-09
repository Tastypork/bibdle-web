import { useCallback, useEffect, useState } from "react";
import type { AuthUser, DayResponse, GameState, GuessEntry, Prompt } from "../api/types";
import { ApiError, type BibdleApi, normalizeGame } from "../api/client";
import { art, type ArtId } from "../assets/manifest";
import e2 from "../assets/spec/e2-slices.json";
import type { BookEntry, CharacterEntry } from "../api/types";
import { GAME_NAME, type GameId } from "../game/constants";
import { afterGameNudge, nextGameLabel, reviewNudge, type DayGames } from "../game/nudge";
import { GAME_IDS } from "../game/constants";
import { phaseFor } from "../game/phase";
import { guessesLeftText } from "../game/remaining";
import { bumpTally, readSeen, rememberSeen } from "../game/seen";
import { channelShare } from "../game/channel";
import { guessLabel, practiceEntriesToSend } from "../game/practice-entries";
import { dayBoxes, resultLabel, rowsFromEntries } from "../share/model";
import { BoxRow } from "../share/BoxRow";
import { IconButton, sliceFrom, TextButton, Wordmark } from "../ui/chrome";
import { GuessBar } from "../ui/guess";
import { usePortrait } from "../ui/media";
import { RevealDialog, RevealStack } from "../ui/reveal";
import { gameCardModel, ResultCard, shareFor } from "../ui/result";
import { FitScale } from "../ui/fit-scale";
import { CLASSIC_CATEGORIES, GuessRow, HintList, LetterMask } from "../ui/tiles";
import { Countdown } from "../ui/chrome";
import { Spot } from "../ui/chrome";

const boardSlice = (e2 as { "board-frame": { slice_insets_at_2x_ltrb: number[] } })["board-frame"].slice_insets_at_2x_ltrb;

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
  onNote,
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
  onNote: (message: string) => void;
}) {
  const portrait = usePortrait();
  const [deal, setDeal] = useState(0);
  const [state, setState] = useState<GameState | null>(null);
  const [phase, setPhase] = useState<"play" | "reveal" | "review">("play");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [fresh, setFresh] = useState(false);
  const loadPortrait = useCallback((url: string) => api.portrait(url), [api]);

  useEffect(() => {
    let cancel = false;
    setLoading(true);
    setError(null);
    setMissing(false);
    setFresh(false);
    setState(null);
    (async () => {
      try {
        if (practice) {
          const next = await api.practiceNext(game, readSeen(game));
          if (cancel) return;
          setState({
            game,
            puzzle_number: null,
            practice_id: next.practice_id,
            status: "not_started",
            prompt: next.prompt,
            hints_unlocked: [],
            entries: [],
            max_guesses: next.max_guesses,
          });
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
    if (!state || state.status === "finished") return;
    setError(null);
    try {
      if (practice && state.practice_id) {
        const result = await api.practiceGuess(game, {
          practice_id: state.practice_id,
          entries: practiceEntriesToSend(state.entries),
          guess: body,
        });
        const next = applyPractice(state, result);
        setState(next);
        if (next.status === "finished") {
          setPhase("reveal");
          rememberSeen(game, state.practice_id);
          bumpTally(next.box !== "red");
        }
      } else {
        const next = await api.guess(game, { index: state.entries.length, ...body });
        setState(next);
        if (next.status === "finished") {
          setPhase("reveal");
          reloadDay();
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "That guess was not accepted.");
    }
  }

  if (loading) return <p className="loading">Loading the puzzle…</p>;
  if (missing) {
    return <Spot kind="noPuzzle" title="No puzzle today" message="This game has no puzzle today. Its box stays gray." action={{ label: "Back to games", onClick: onBack }} />;
  }
  if (!state) {
    return <Spot kind="error" title="Couldn't open the game" message={error ?? "Try again in a moment."} action={{ label: "Back to games", onClick: onBack }} />;
  }

  const backdrop = art[`B3.${game}.${portrait ? "portrait" : "landscape"}` as ArtId];
  const games: DayGames | null = day
    ? (Object.fromEntries(
        GAME_IDS.map((id) => [id, { status: id === game && state.status === "finished" ? "finished" : day.games[id].status }]),
      ) as DayGames)
    : null;
  const after = !practice && games && state.status === "finished" ? afterGameNudge(games, game) : null;
  const review = !practice && games && state.status === "finished" ? reviewNudge(games, game) : null;
  const boxes = day
    ? dayBoxes({
        ...day.games,
        [game]: { ...day.games[game], status: state.status, box: state.box ?? day.games[game].box },
      })
    : [];
  const leftLine = guessesLeftText(game, state.status, state.entries.length, state.max_guesses);
  const letters = letterPattern(state);
  const watch = `${state.entries.length}:${state.hints_unlocked.length}:${phase}:${letters ?? ""}:${state.prompt.type}`;

  return (
    <div className="game-page" style={{ backgroundImage: `url(${backdrop})` }} data-testid={`game-${game}`}>
      <header className="topbar">
        <button type="button" className="back-link" onClick={onBack}>
          <img src={art["E4.back-to-hub"]} alt="" /> Back to games
        </button>
        <Wordmark height={40} />
        <h1>
          {GAME_NAME[game]}
          {practice ? " · Practice" : day?.puzzle_number ? ` · #${day.puzzle_number}` : ""}
        </h1>
        <IconButton icon={art["E4.help"]} label="Help" onClick={onHelp} />
      </header>
      <FitScale watch={watch}>
      <div className="board" style={sliceFrom(boardSlice, art["E2.board-frame"])}>
        <Prompt state={state} />
        {game === "classic" && letters && <LetterMask pattern={letters} />}
        <HintList hints={state.hints_unlocked} />
        {state.entries.length === 0 && phase === "play" && state.prompt.type === "none" && game !== "classic" && (
          <img className="empty-spot" src={art["E5.empty"]} alt="" />
        )}
        {game === "emoji" ? (
          <WrongNames entries={state.entries} characters={characters} books={books} />
        ) : (
          <ol className="guesses">
            {state.entries.map((entry) => (
              <GuessRow
                key={entry.index}
                name={guessLabel(entry.guess, characters, books)}
                cells={rowsFromEntries(game, [entry])[0]}
                categories={game === "classic" ? CLASSIC_CATEGORIES : undefined}
              />
            ))}
          </ol>
        )}
        {game === "scripture-or-shakespeare" && state.entries.length > 0 && (
          <ol className="round-sources">
            {state.entries.map((entry) =>
              entry.feedback.type === "scripture-or-shakespeare" ? (
                <li key={entry.index}>
                  {entry.feedback.correct ? "Right" : "Wrong"} · {entry.feedback.source === "scripture" ? "Scripture" : "Shakespeare"}
                </li>
              ) : null,
            )}
          </ol>
        )}
        {phase === "play" && game !== "scripture-or-shakespeare" && (
          <GuessBar
            mode={game === "verse" ? "books" : "characters"}
            characters={characters}
            books={books}
            entries={state.entries}
            disabled={false}
            onSubmit={(id) => void send({ guess_id: id })}
          />
        )}
        {phase === "play" && game === "scripture-or-shakespeare" && state.prompt.type === "passage" && (
          <div className="choices">
            <button type="button" className="choice" onClick={() => void send({ answer: "scripture" })}>
              <img src={art["B4.scripture"]} alt="" /> Scripture
            </button>
            <button type="button" className="choice" onClick={() => void send({ answer: "shakespeare" })}>
              <img src={art["B4.shakespeare"]} alt="" /> Shakespeare
            </button>
          </div>
        )}
        {leftLine && <p className="left-count">{leftLine}</p>}
        {error && (
          <p className="guess-message" role="alert">
            {error}
          </p>
        )}
      </div>
      {state.status === "finished" && phase === "review" && (
        <section className="after">
          {!fresh && <img className="review-banner" src={art["E5.review"]} alt="" />}
          {fresh && after?.kind === "complete" && <RevealStack kind="all-five" className="mini" />}
          <ResultCard
            model={gameCardModel(state, practice, user, day?.date_pt)}
            shareText={shareFor(state, practice)}
            channel={channelShare(practice, guildId)}
            api={api}
            onNote={onNote}
          />
          {!practice && (
            <BoxRow
              boxes={boxes}
              gold={Boolean(fresh && after?.kind === "complete")}
              guesses={GAME_IDS.map((id) => (id === game && state.status === "finished" ? state.entries.length : day?.games[id]?.guesses_used))}
              results={GAME_IDS.map((id) => (id === game && state.status === "finished" ? resultLabel(game, state.entries, state.status) : undefined))}
            />
          )}
          {fresh && after?.kind === "more" && (
            <>
              <p className="nudge-line">{after.line}</p>
              {after.next && <TextButton onClick={() => onOpen(after.next!)}>{nextGameLabel(after.next)}</TextButton>}
            </>
          )}
          {fresh && after?.kind === "complete" && (
            <>
              <p className="nudge-line">{after.line}</p>
              <TextButton onClick={onDayCard}>Day card</TextButton>
              {day && <Countdown iso={day.next_reset_at} compact />}
            </>
          )}
          {!fresh && review?.kind === "more" && review.line && (
            <>
              <p className="nudge-line">{review.line}</p>
              {review.next && <TextButton onClick={() => onOpen(review.next!)}>{nextGameLabel(review.next)}</TextButton>}
            </>
          )}
          {!fresh && review?.kind === "done" && day && <Countdown iso={day.next_reset_at} compact />}
          {!practice && (
            <button type="button" className="text-link" onClick={onBack}>
              Back to games
            </button>
          )}
          {!practice && (
            <div className="quick-links">
              {GAME_IDS.filter((id) => id !== game).map((id) => {
                const open = games?.[id].status !== "finished";
                return (
                  <button key={id} type="button" className={open ? "quick on" : "quick"} onClick={() => onOpen(id)}>
                    {GAME_NAME[id]}
                    {open ? " · Play" : ""}
                  </button>
                );
              })}
            </div>
          )}
          {practice && (
            <TextButton onClick={() => setDeal((value) => value + 1)}>
              <img src={art["E4.next-puzzle"]} alt="" /> Next puzzle
            </TextButton>
          )}
        </section>
      )}
      </FitScale>
      {phase === "reveal" && state.reveal && (
        <RevealDialog
          reveal={state.reveal}
          solved={state.box !== "red"}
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

function letterPattern(state: GameState): string | undefined {
  const direct = state.name_letters?.trim();
  if (direct) return direct;
  const fromHint = state.hints_unlocked.find((hint) => hint.id === "letters")?.value?.trim();
  return fromHint || undefined;
}

function classicTrivia(state: GameState): string | undefined {
  const field = state.trivia?.trim();
  if (field) return field;
  if (state.prompt.type === "none" && state.prompt.trivia?.trim()) return state.prompt.trivia.trim();
  if (state.prompt.type === "text" && state.prompt.text.trim()) return state.prompt.text.trim();
  return undefined;
}

export function emojiSlots(prompt: Extract<Prompt, { type: "emoji" }>): string[] {
  if (prompt.emoji.some((glyph) => glyph === "?")) return prompt.emoji;
  const hidden = prompt.hidden ?? 0;
  if (hidden <= 0) return prompt.emoji;
  return [...prompt.emoji, ...Array.from({ length: hidden }, () => "?")];
}

function Prompt({ state }: { state: GameState }) {
  if (state.game === "classic") {
    const line = classicTrivia(state);
    return (
      <div className="classic-prompt" data-testid="classic-prompt">
        <p className="classic-ask">Name the character</p>
        {line && <p className="classic-trivia">{line}</p>}
      </div>
    );
  }
  if (state.prompt.type === "text") return <blockquote className="prompt-text">{state.prompt.text}</blockquote>;
  if (state.prompt.type === "emoji") {
    const slots = emojiSlots(state.prompt);
    const hidden = slots.filter((glyph) => glyph === "?").length;
    return (
      <div>
        <p className="emoji-row" data-testid="emoji-row" aria-label={`${slots.length - hidden} emoji shown, ${hidden} hidden`}>
          {slots.map((glyph, index) => (
            <span key={`${glyph}-${index}`} className={glyph === "?" ? "emoji-slot is-hidden" : "emoji-slot"}>
              {glyph}
            </span>
          ))}
        </p>
        {state.status !== "finished" && !state.hints_unlocked.some((hint) => hint.id === "written") && (
          <p className="emoji-note">Each wrong guess reveals another emoji.</p>
        )}
      </div>
    );
  }
  if (state.prompt.type === "passage") {
    return (
      <blockquote className="prompt-text">
        <span className="round-label">
          Passage {state.prompt.round} of {state.prompt.total}
        </span>
        {state.prompt.text}
      </blockquote>
    );
  }
  return null;
}

function WrongNames({
  entries,
  characters,
  books,
}: {
  entries: GuessEntry[];
  characters: CharacterEntry[];
  books: BookEntry[];
}) {
  const wrong = entries.filter((entry) => entry.feedback.type === "emoji" && !entry.feedback.correct);
  if (wrong.length === 0) return null;
  return (
    <ul className="wrong-names" aria-label="Wrong guesses">
      {wrong.map((entry) => (
        <li key={entry.index}>{guessLabel(entry.guess, characters, books)}</li>
      ))}
    </ul>
  );
}
