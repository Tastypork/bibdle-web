import { useEffect, useRef, useState } from "react";
import type { AuthUser, DayResponse, GuessLists } from "./api/types";
import { BibdleApi } from "./api/client";
import { connectDiscord, detectSurface } from "./discord";
import { GAME_IDS, isGameId, type GameId } from "./game/constants";
import { helpSeen, markHelpSeen, readTally } from "./game/seen";
import { dayBoxes } from "./share/model";
import { channelShare } from "./game/channel";
import { GameScreen } from "./screens/Game";
import { Hub } from "./screens/Hub";
import type { HelpTab } from "./ui/help";
import { HelpSheet } from "./ui/help";
import { Splash, Spot, TextButton, Toast } from "./ui/chrome";
import { FitScale } from "./ui/fit-scale";
import { dayCardModel, dayShare, ResultCard } from "./ui/result";

interface Ready {
  practice: boolean;
  api: BibdleApi;
  user?: AuthUser;
}

export function App() {
  const [boot, setBoot] = useState<"loading" | "error" | Ready>("loading");
  const [error, setError] = useState("Couldn't connect.");
  const [day, setDay] = useState<DayResponse | null>(null);
  const [lists, setLists] = useState<GuessLists | null>(null);
  const [path, setPath] = useState(() => window.location.pathname);
  const [help, setHelp] = useState(false);
  const [helpTab, setHelpTab] = useState<HelpTab>("basics");
  const [toast, setToast] = useState<string | null>(null);
  const [dayOpen, setDayOpen] = useState(false);
  const [dayTick, setDayTick] = useState(0);
  const [tally, setTally] = useState(() => readTally());
  const autoHelp = useRef(false);
  const routed = useRef(false);

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function go(pathname: string) {
    window.history.pushState({}, "", `${pathname}${window.location.search}`);
    setPath(pathname);
    setTally(readTally());
  }

  useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        if (__BIBDLE_API_MODE__ === "mock") {
          const { startMock } = await import("./mock/browser");
          await startMock();
        }
        const surface = detectSurface();
        const api = new BibdleApi();
        if (surface.kind === "practice") {
          if (!cancel) setBoot({ practice: true, api });
          return;
        }
        const auth = await connectDiscord(api, surface.kind === "preview");
        if (!cancel) setBoot({ practice: false, api, user: auth.user });
      } catch (err) {
        if (!cancel) {
          setError(err instanceof Error ? err.message : "Couldn't connect.");
          setBoot("error");
        }
      }
    })();
    return () => {
      cancel = true;
    };
  }, []);

  useEffect(() => {
    if (boot === "loading" || boot === "error") return;
    let cancel = false;
    boot.api
      .lists()
      .then((next) => {
        if (!cancel) setLists(next);
      })
      .catch(() => {
        if (!cancel) setToast("The name list could not be loaded.");
      });
    return () => {
      cancel = true;
    };
  }, [boot]);

  useEffect(() => {
    if (boot === "loading" || boot === "error" || boot.practice) return;
    let cancel = false;
    boot.api
      .day()
      .then((next) => {
        if (!cancel) setDay(next);
      })
      .catch((err: unknown) => {
        if (!cancel) setToast(err instanceof Error ? err.message : "Today's puzzles could not be loaded.");
      });
    return () => {
      cancel = true;
    };
  }, [boot, dayTick]);

  useEffect(() => {
    if (boot === "loading" || boot === "error" || autoHelp.current) return;
    if (boot.practice) {
      if (!helpSeen()) {
        autoHelp.current = true;
        setHelpTab("basics");
        setHelp(true);
        markHelpSeen();
      }
      return;
    }
    if (!day) return;
    if (!day.help_seen_at) {
      autoHelp.current = true;
      setHelpTab("basics");
      setHelp(true);
      void boot.api.helpSeen().then(() => setDayTick((value) => value + 1));
    }
  }, [boot, day]);

  useEffect(() => {
    if (boot === "loading" || boot === "error" || routed.current) return;
    routed.current = true;
    const requested = new URLSearchParams(window.location.search).get("game");
    if (requested && isGameId(requested) && window.location.pathname === "/") go(`/play/${requested}`);
  }, [boot]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  if (boot === "loading") return <Splash label="Connecting…" />;
  if (boot === "error") return <Spot kind="error" title="Bibdle didn't connect" message={error} />;

  const match = /^\/play\/([^/]+)/.exec(path);
  const requestedGame = match ? decodeURIComponent(match[1]) : "";
  const game = isGameId(requestedGame) ? requestedGame : null;
  const practice = boot.practice;

  function openHelp(tab: HelpTab) {
    setHelpTab(tab);
    setHelp(true);
  }

  return (
    <>
      {game ? (
        <GameScreen
          game={game}
          practice={practice}
          api={boot.api}
          characters={lists?.characters ?? []}
          books={lists?.books ?? []}
          day={day}
          user={boot.user}
          guildId={boot.api.guildId}
          onBack={() => go("/")}
          onOpen={(next) => go(`/play/${next}`)}
          onHelp={() => openHelp(game)}
          onDayCard={() => setDayOpen(true)}
          reloadDay={() => setDayTick((value) => value + 1)}
          onNote={setToast}
        />
      ) : (
        <Hub
          practice={practice}
          day={practice ? null : day}
          tally={tally}
          onPlay={(next: GameId) => go(`/play/${next}`)}
          onHelp={() => openHelp("basics")}
          onDayCard={() => setDayOpen(true)}
        />
      )}
      {help && (
        <HelpSheet
          tab={helpTab}
          practice={practice}
          nextReset={day?.next_reset_at}
          onTab={setHelpTab}
          onClose={() => setHelp(false)}
        />
      )}
      {dayOpen && day && !practice && (
        <div className="modal-backdrop" onMouseDown={() => setDayOpen(false)}>
          <div className="day-dialog" onMouseDown={(event) => event.stopPropagation()}>
            <FitScale watch={String(day.puzzle_number)}>
            <ResultCard
              model={dayCardModel({
                puzzleNumber: day.puzzle_number,
                datePt: day.date_pt,
                boxes: dayBoxes(day.games),
                guesses: GAME_IDS.map((id) => day.games[id].guesses_used),
                user: boot.user,
              })}
              shareText={dayShare(day.puzzle_number, dayBoxes(day.games))}
              channel={channelShare(false, boot.api.guildId)}
              api={boot.api}
              onNote={setToast}
            />
            </FitScale>
            <TextButton onClick={() => setDayOpen(false)}>Close</TextButton>
          </div>
        </div>
      )}
      <Toast message={toast} />
    </>
  );
}
