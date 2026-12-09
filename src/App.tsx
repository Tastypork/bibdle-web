import { useCallback, useEffect, useRef, useState } from "react";
import type { AuthUser, DayResponse, GuessLists } from "./api/types";
import { BibdleApi } from "./api/client";
import { connectDiscord, detectSurface, watchLayout, type LayoutMode } from "./discord";
import { channelShare } from "./game/channel";
import { GAME_IDS, isGameId, type GameId } from "./game/constants";
import { helpSeen, markHelpSeen, readTally } from "./game/seen";
import { GameScreen } from "./screens/Game";
import { HomeScreen } from "./screens/Home";
import { LeaderboardScreen } from "./screens/Leaderboard";
import { BoxFace } from "./share/BoxRow";
import { dayBoxes, squareLabel } from "./share/model";
import { GuideBody, GuideSheet, type GuideTopic } from "./ui/guide";
import { StateMessage, Toast } from "./ui/kit";
import { useMedia } from "./ui/media";
import { withTransition } from "./ui/motion";
import { CardImage, dayCardModel, dayShare, ShareBar, useCard } from "./ui/result";
import { ScreenTitle, Splash, TabBar, TopNav, Wordmark, tabsFor, type TabId } from "./ui/shell";
import { Sheet } from "./ui/sheet";

interface Ready {
  practice: boolean;
  api: BibdleApi;
  user?: AuthUser;
}

const TAB_PATH: Record<TabId, string> = { today: "/", leaderboard: "/leaderboard", guide: "/guide" };

function routeFor(path: string): { tab: TabId; game: GameId | null } {
  const match = /^\/play\/([^/]+)/.exec(path);
  const requested = match ? decodeURIComponent(match[1]) : "";
  if (isGameId(requested)) return { tab: "today", game: requested };
  if (path.startsWith("/leaderboard")) return { tab: "leaderboard", game: null };
  if (path.startsWith("/guide")) return { tab: "guide", game: null };
  return { tab: "today", game: null };
}

export function App() {
  const [boot, setBoot] = useState<"loading" | "error" | Ready>("loading");
  const [error, setError] = useState("Couldn't connect.");
  const [day, setDay] = useState<DayResponse | null>(null);
  const [lists, setLists] = useState<GuessLists | null>(null);
  const [path, setPath] = useState(() => window.location.pathname);
  const [help, setHelp] = useState(false);
  const [topic, setTopic] = useState<GuideTopic>("basics");
  const [toast, setToast] = useState<string | null>(null);
  const [dayOpen, setDayOpen] = useState(false);
  const [dayTick, setDayTick] = useState(0);
  const [tally, setTally] = useState(() => readTally());
  const [focusGame, setFocusGame] = useState<GameId | null>(null);
  const [layout, setLayout] = useState<LayoutMode>("full");
  const tiny = useMedia("(max-width: 259px), (max-height: 199px)");
  const autoHelp = useRef(false);
  const routed = useRef(false);

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => watchLayout(setLayout), []);

  const go = useCallback((pathname: string, direction: "forward" | "back" | "tab" = "forward") => {
    if (pathname === window.location.pathname) return;
    withTransition(() => {
      window.history.pushState({}, "", `${pathname}${window.location.search}`);
      setPath(pathname);
      setTally(readTally());
    }, direction);
  }, []);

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
        setTopic("basics");
        setHelp(true);
        markHelpSeen();
      }
      return;
    }
    if (!day) return;
    if (!day.help_seen_at) {
      autoHelp.current = true;
      setTopic("basics");
      setHelp(true);
      void boot.api.helpSeen().then(() => setDayTick((value) => value + 1));
    }
  }, [boot, day]);

  useEffect(() => {
    if (boot === "loading" || boot === "error" || routed.current) return;
    routed.current = true;
    const requested = new URLSearchParams(window.location.search).get("game");
    if (requested && isGameId(requested) && window.location.pathname === "/") go(`/play/${requested}`);
  }, [boot, go]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  if (boot === "loading") return <Splash label="Connecting" />;
  if (boot === "error") {
    return (
      <div className="app app-error">
        <StateMessage mood="error" title="Bibdle didn't connect" message={error} action={{ label: "Try again", onClick: () => window.location.reload() }} />
      </div>
    );
  }

  const practice = boot.practice;
  const api = boot.api;
  const route = routeFor(path);
  const tabs = tabsFor(practice, Boolean(api.guildId));
  const tab = tabs.some((item) => item.id === route.tab) ? route.tab : "today";
  const game = route.game;

  if (layout === "pip" || tiny) return <PipCard day={practice ? null : day} />;

  function openGame(next: GameId) {
    setFocusGame(next);
    go(`/play/${next}`, "forward");
  }

  function openHelp(next: GuideTopic) {
    setTopic(next);
    setHelp(true);
  }

  return (
    <div className="app" data-nav={game ? "game" : "tabs"} data-practice={practice || undefined} data-loaded={practice || day ? "true" : undefined}>
      {!game && <TopNav tabs={tabs} current={tab} onTab={(next) => go(TAB_PATH[next], "tab")} />}
      <div className="app-main">
        {game ? (
          <GameScreen
            key={game}
            game={game}
            practice={practice}
            api={api}
            characters={lists?.characters ?? []}
            books={lists?.books ?? []}
            day={day}
            user={boot.user}
            guildId={api.guildId}
            onBack={() => go("/", "back")}
            onOpen={openGame}
            onHelp={() => openHelp(game)}
            onDayCard={() => setDayOpen(true)}
            reloadDay={() => setDayTick((value) => value + 1)}
          />
        ) : tab === "leaderboard" ? (
          <LeaderboardScreen api={api} userId={boot.user?.id} />
        ) : tab === "guide" ? (
          <div className="tab-screen guide-screen" data-testid="guide">
            <ScreenTitle title="Guide" />
            <GuideBody topic={topic} practice={practice} nextReset={day?.next_reset_at} onTopic={setTopic} />
          </div>
        ) : (
          <HomeScreen practice={practice} day={practice ? null : day} tally={tally} focusGame={focusGame} onPlay={openGame} onDayCard={() => setDayOpen(true)} />
        )}
      </div>
      {!game && <TabBar tabs={tabs} current={tab} onTab={(next) => go(TAB_PATH[next], "tab")} />}
      {help && <GuideSheet topic={topic} practice={practice} nextReset={day?.next_reset_at} onTopic={setTopic} onClose={() => setHelp(false)} />}
      {dayOpen && day && !practice && <DayCardSheet day={day} user={boot.user} api={api} onClose={() => setDayOpen(false)} />}
      <Toast message={toast} />
    </div>
  );
}

/** The whole day on one card, in a sheet with the share buttons under it. */
function DayCardSheet({ day, user, api, onClose }: { day: DayResponse; user?: AuthUser; api: BibdleApi; onClose: () => void }) {
  const boxes = dayBoxes(day.games);
  const model = dayCardModel({
    puzzleNumber: day.puzzle_number,
    datePt: day.date_pt,
    boxes,
    guesses: GAME_IDS.map((id) => day.games[id].guesses_used),
    user,
    streak: day.streak?.daily?.current,
  });
  const card = useCard(model);
  return (
    <Sheet
      label="Day card"
      title="Day card"
      onClose={onClose}
      size="tall"
      className="day-sheet"
      testId="day-sheet"
      footer={<ShareBar model={model} card={card} shareText={dayShare(day.puzzle_number, boxes)} channel={channelShare(false, api.guildId)} api={api} />}
    >
      <div className="day-card">
        <CardImage model={model} card={card} />
      </div>
    </Sheet>
  );
}

/** The small tile Discord shows while the Activity is minimized: the name and today's five boxes. */
function PipCard({ day }: { day: DayResponse | null }) {
  const boxes = day ? dayBoxes(day.games) : null;
  return (
    <div className="pip-card" data-testid="pip">
      <Wordmark height={40} />
      {boxes && day && (
        <div className="pip-boxes" role="group" aria-label="Today's five games">
          {GAME_IDS.map((id, index) => (
            <BoxFace key={id} color={boxes[index] ?? "gray"} size={24} label={squareLabel(id, boxes[index], day.games[id]?.guesses_used)} />
          ))}
        </div>
      )}
    </div>
  );
}
