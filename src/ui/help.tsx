import { useEffect, useRef, type ReactNode } from "react";
import { art, type ArtId } from "../assets/manifest";
import e8 from "../assets/spec/e8-help-headers.json";
import type { GameId } from "../game/constants";
import { formatRemaining, useNow } from "./media";
import { directionCue } from "../share/model";
import { TileView } from "./tiles";
import { BoxFace } from "../share/BoxRow";
import { sliceStyle, IconButton } from "./chrome";
import { FitPages } from "./fit-pages";
import { ERA_BOOKS, ERA_NOTE } from "./eras";

export type HelpTab = "basics" | GameId | "boxes";

const TABS: { id: HelpTab; label: string; art: ArtId }[] = [
  { id: "basics", label: "Basics", art: "E8.basics" },
  { id: "classic", label: "Classic", art: "E8.classic" },
  { id: "quote", label: "Quote", art: "E8.quote" },
  { id: "emoji", label: "Emoji", art: "E8.emoji" },
  { id: "verse", label: "Verse", art: "E8.verse" },
  { id: "scripture-or-shakespeare", label: "Scripture or Shakespeare", art: "E8.scripture-or-shakespeare" },
  { id: "boxes", label: "Boxes & streaks", art: "E8.boxes" },
];

const safe = e8.title_safe_zone_1x;

export function HelpSheet({
  tab,
  practice,
  nextReset,
  onTab,
  onClose,
}: {
  tab: HelpTab;
  practice: boolean;
  nextReset?: string;
  onTab: (tab: HelpTab) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const tabs = practice ? TABS.filter((item) => item.id !== "boxes") : TABS;
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("button")?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const current = tabs.find((item) => item.id === tab) ?? tabs[0];

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div
        className="help-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="How to play"
        ref={ref}
        style={sliceStyle("modal", art["E1.modal"])}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="help-top">
          <IconButton icon={art["E4.close"]} label="Close help" onClick={onClose} />
        </div>
        <div className="help-tabs" role="tablist" aria-label="Help topics">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={tab === item.id ? "tab on" : "tab"}
              style={sliceStyle(tab === item.id ? "tab-active" : "tab-inactive", art[tab === item.id ? "E1.tab-active" : "E1.tab-inactive"])}
              onClick={() => onTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="help-hero" style={{ backgroundImage: `url(${art[current.art]})` }}>
          <h2
            style={{
              left: `${(safe[0] / 1200) * 100}%`,
              top: `${(safe[1] / 400) * 100}%`,
              width: `${(safe[2] / 1200) * 100}%`,
              height: `${(safe[3] / 400) * 100}%`,
            }}
          >
            {current.label}
          </h2>
        </div>
        <FitPages key={`${tab}-${practice ? "practice" : "daily"}`} sections={sectionsFor(tab, practice, nextReset)} />
      </div>
    </div>
  );
}

function sectionsFor(tab: HelpTab, practice: boolean, nextReset?: string): ReactNode[] {
  if (tab === "basics") return practice ? practiceBasics() : dailyBasics(nextReset);
  if (tab === "classic") return classicSections();
  if (tab === "quote") return quoteSections();
  if (tab === "emoji") return emojiSections();
  if (tab === "verse") return verseSections();
  if (tab === "scripture-or-shakespeare") return sssSections();
  return boxesSections();
}

function block(text: ReactNode, key: string) {
  return (
    <div key={key} className="prose">
      {text}
    </div>
  );
}

function practiceBasics(): ReactNode[] {
  return [
    block(<p>Bibdle has five Bible puzzles: Classic, Quote, Emoji, Verse, and Scripture or Shakespeare. Every passage is from the King James Version.</p>, "p1"),
    block(<p>Practice as much as you like. Puzzles are past daily puzzles, nothing is saved, and there are no boxes, streaks or leaderboards here. Play the daily game on Discord.</p>, "p2"),
    block(<p>Classic, Quote, Emoji and Verse give you <strong>6 guesses</strong>. Scripture or Shakespeare has <strong>3 rounds</strong>.</p>, "p3"),
    block(<p>Type a guess and pick from the list, or open the <strong>satchel</strong> to browse names or books. Tap one, then press <strong>Guess</strong>. A name that isn't on the list, or one you already tried, doesn't use up a guess.</p>, "p4"),
    block(<p>When the game ends, by solving it or after your last guess, the answer is revealed and no more guesses are accepted.</p>, "p5"),
  ];
}

function dailyBasics(nextReset?: string): ReactNode[] {
  return [
    block(<p>Bibdle has five Bible puzzles every day: Classic, Quote, Emoji, Verse, and Scripture or Shakespeare. Every passage is from the King James Version.</p>, "b1"),
    block(<BasicsClock nextReset={nextReset} />, "b2"),
    block(<p>You can play each day's puzzle once. Open a finished game again to look back at your answers.</p>, "b3"),
    block(<p>Classic, Quote, Emoji and Verse give you <strong>6 guesses</strong>. Scripture or Shakespeare has <strong>3 rounds</strong>.</p>, "b4"),
    block(<p>Type a guess and pick from the list, or open the <strong>satchel</strong> to browse names or books. Tap one, then press <strong>Guess</strong>. A name that isn't on the list, or one you already tried, doesn't use up a guess.</p>, "b5"),
    block(<p>When the game ends, by solving it or after your last guess, the answer is revealed and no more guesses are accepted.</p>, "b6"),
    block(<p>If a game is still open at midnight Pacific with at least one guess in it, it closes as a miss.</p>, "b7"),
    block(<p><strong>Play all five every day for your best score.</strong> Finishing even one game puts you on today's scoreboard.</p>, "b8"),
  ];
}

function BasicsClock({ nextReset }: { nextReset?: string }) {
  const now = useNow();
  const left = nextReset ? formatRemaining(nextReset, now) : null;
  return (
    <p>
      Everyone gets the same puzzles. New puzzles arrive at midnight Pacific time.
      {left && (
        <>
          {" "}
          That's {left.local} where you are. {left.hours}h {String(left.minutes).padStart(2, "0")}m left.
        </>
      )}
    </p>
  );
}

function Swatch({ kind, word }: { kind: "match" | "partial" | "miss" | "notStated" | "white"; word: string }) {
  return (
    <span className="swatch">
      <TileView cell={{ kind, label: word }} />
    </span>
  );
}

function classicSections(): ReactNode[] {
  const rows: { tile: string; green: string; yellow: string; gray: string }[] = [
    { tile: "Testament", green: "Same Testament", yellow: "—", gray: "Different Testament" },
    {
      tile: "Book (where they first appear)",
      green: "Same book",
      yellow: "Different book, same section of the Bible (Law, History, Wisdom, Prophets, Gospels, Acts and Epistles, Revelation)",
      gray: "Different section",
    },
    { tile: "Role", green: "Exactly the same roles", yellow: "At least one role in common", gray: "No roles in common" },
    {
      tile: "People (tribe or nation)",
      green: "Same tribe or nation",
      yellow: "Both are Israelites, but different tribes (or one tribe isn't stated)",
      gray: "Different, and not both Israelites",
    },
    {
      tile: "Era",
      green: "Same era",
      yellow: "One era away. The arrow shows which way",
      gray: "Two or more eras away. The arrow shows which way",
    },
    { tile: "Gender", green: "Same", yellow: "—", gray: "Different" },
  ];
  return [
    block(
      <p>
        <strong>Classic: name the Bible character.</strong> Each guess shows six tiles comparing your character with the answer.
      </p>,
      "intro",
    ),
    block(
      <div className="swatches">
        <Swatch kind="match" word="Match" />
        <Swatch kind="partial" word="Partial" />
        <Swatch kind="miss" word="Miss" />
        <Swatch kind="notStated" word="Not stated" />
      </div>,
      "swatches",
    ),
    ...rows.map((row) =>
      block(
        <div className="rule-row">
          <h3>{row.tile}</h3>
          <p><strong>Green.</strong> {row.green}</p>
          <p><strong>Yellow.</strong> {row.yellow}</p>
          <p><strong>Gray.</strong> {row.gray}</p>
        </div>,
        row.tile,
      ),
    ),
    block(
      <p>
        <strong>Arrows:</strong> on a wrong era, <img className="inline-arrow" src={art[directionCue("up").asset]} alt="Up arrow. The answer is earlier." /> means the answer lived earlier and <img className="inline-arrow" src={art[directionCue("down").asset]} alt="Down arrow. The answer is later." /> means later. The eras in order: Creation and early world, Patriarchs, Exodus and wilderness, Conquest and judges, United kingdom, Divided kingdom, Exile and return, Life of Jesus, Early church.
      </p>,
      "arrows",
    ),
    block(<p><strong>"Not stated"</strong> (gray) means the King James text doesn't settle that detail for the person you guessed.</p>, "not-stated"),
    block(
      <p>
        <strong>Letters:</strong> before your 2nd guess, before your 4th guess and before your 5th guess, one more letter of the answer's name is shown. The last letter of the name is never shown.
      </p>,
      "letters",
    ),
    block(<p>All six tiles green means you've got it.</p>, "win"),
    block(
      <div>
        <h3 data-testid="eras-heading">Eras</h3>
        <p>The eras, in order, and the books where that era's story is told. A book can appear under more than one era when its story crosses eras.</p>
      </div>,
      "eras-intro",
    ),
    ...ERA_BOOKS.map((era) =>
      block(
        <div className="era-row">
          <h3>{era.era}</h3>
          <p>{era.books}</p>
        </div>,
        era.era,
      ),
    ),
    block(<p>{ERA_NOTE}</p>, "era-note"),
  ];
}

function quoteSections(): ReactNode[] {
  return [
    block(<p><strong>Quote: who said it?</strong> You see words a Bible character spoke, quoted exactly.</p>, "q1"),
    block(<p>Each guess is right or wrong.</p>, "q2"),
    block(<p><strong>Hints:</strong> before guess 2, the speaker's first letter. Before guess 4, the book. Before guess 5, the chapter.</p>, "q3"),
    block(<p>The reveal shows the speaker and the full reference.</p>, "q4"),
  ];
}

function emojiSections(): ReactNode[] {
  return [
    block(<p><strong>Emoji: who is this?</strong> A character is shown in emoji.</p>, "e1"),
    block(<p>You start with one emoji. Emoji not yet shown appear as ?. Each wrong guess adds another (up to 5).</p>, "e2"),
    block(<p>When all the emoji are showing, your next wrong guess unlocks a short written clue.</p>, "e3"),
    block(<p>Each guess is right or wrong. The reveal explains every emoji.</p>, "e4"),
  ];
}

function verseSections(): ReactNode[] {
  return [
    block(<p><strong>Verse: which book is this verse from?</strong> Each guess gets one tile and an arrow.</p>, "v1"),
    block(
      <div className="swatches">
        <Swatch kind="match" word="Right book" />
        <Swatch kind="partial" word="Same section" />
        <Swatch kind="white" word="Same Testament" />
        <Swatch kind="miss" word="Wrong Testament" />
      </div>,
      "v2",
    ),
    block(
      <table>
        <thead><tr><th>Tile</th><th>Means</th></tr></thead>
        <tbody>
          <tr><th>Green</th><td>Right book</td></tr>
          <tr><th>Yellow</th><td>Wrong book, same section</td></tr>
          <tr><th>White outline</th><td>Wrong section, same Testament</td></tr>
          <tr><th>Gray</th><td>Wrong Testament</td></tr>
        </tbody>
      </table>,
      "v3",
    ),
    block(
      <p>
        <strong>Arrows:</strong> <img className="inline-arrow" src={art[directionCue("up").asset]} alt="Up arrow. The answer is earlier." /> means the answer comes earlier in the Bible's book order and <img className="inline-arrow" src={art[directionCue("down").asset]} alt="Down arrow. The answer is later." /> means later.
      </p>,
      "v4",
    ),
    block(<p><strong>Hints:</strong> after wrong guess 1, the Testament. After 2, the section. After 3, how many chapters the book has.</p>, "v5"),
    block(<p>The reveal shows the book, chapter and verse.</p>, "v6"),
  ];
}

function sssSections(): ReactNode[] {
  return [
    block(<p><strong>Scripture or Shakespeare: which is it?</strong> Three passages, one at a time. Tap Scripture or Shakespeare for each.</p>, "s1"),
    block(
      <p className="choice-sample">
        <img src={art["B4.scripture"]} alt="" /> Scripture
        <img src={art["B4.shakespeare"]} alt="" /> Shakespeare
      </p>,
      "s2",
    ),
    block(<p>Every day has at least one of each.</p>, "s3"),
    block(<p>After each answer, you see whether you were right and where the passage comes from.</p>, "s4"),
    block(<p>Answers are final, and the game ends after the third passage.</p>, "s5"),
  ];
}

function boxesSections(): ReactNode[] {
  return [
    block(<p>Each game you finish earns one box. Your five boxes make your row for the day.</p>, "x1"),
    block(
      <div className="swatches boxes">
        <span><BoxFace color="green" /><span>Green</span></span>
        <span><BoxFace color="yellow" /><span>Yellow</span></span>
        <span><BoxFace color="orange" /><span>Orange</span></span>
        <span><BoxFace color="red" /><span>Red</span></span>
        <span><BoxFace color="gray" /><span>Gray</span></span>
      </div>,
      "x2",
    ),
    block(
      <table>
        <thead>
          <tr><th>Box</th><th>Classic, Quote, Emoji, Verse</th><th>Scripture or Shakespeare</th></tr>
        </thead>
        <tbody>
          <tr><th>Green</th><td>Solved on your 1st guess</td><td>All 3 right</td></tr>
          <tr><th>Yellow</th><td>Solved on guess 2 or 3</td><td>1 wrong</td></tr>
          <tr><th>Orange</th><td>Solved on guess 4, 5 or 6</td><td>—</td></tr>
          <tr><th>Red</th><td>Not solved</td><td>2 or 3 wrong</td></tr>
          <tr><th>Gray</th><td>Not played</td><td>Not played</td></tr>
        </tbody>
      </table>,
      "x3",
    ),
    block(<p>Fewer guesses and more right answers rank you higher on your server's leaderboard. Finish all five for your best score and a row with no gray.</p>, "x4"),
    block(
      <div>
        <p><strong>Streaks:</strong></p>
        <ul>
          <li><strong>Daily streak:</strong> days in a row you finished at least one game.</li>
          <li><strong>Full-day streak:</strong> days in a row you finished all five.</li>
          <li><strong>Game streak:</strong> days in a row you played that game.</li>
          <li><strong>Solve streak:</strong> days in a row you solved that game (green, yellow or orange).</li>
          <li><strong>Perfect streak:</strong> days in a row with all 3 right in Scripture or Shakespeare.</li>
          <li>A streak breaks only when midnight Pacific passes without it.</li>
        </ul>
      </div>,
      "x5",
    ),
    block(<p>Leaderboards and scoreboards belong to each Discord server. Your results count in every server you've played Bibdle in.</p>, "x6"),
  ];
}
