import { useEffect, useRef, type ReactNode } from "react";
import type { BoxColor } from "../api/types";
import { art, type ArtId } from "../assets/manifest";
import type { GameId } from "../game/constants";
import { emojiScalePhrase, guessScalePhrase, scriptureScalePhrase } from "../game/result-color";
import { BoxFace } from "../share/BoxRow";
import { directionCue, type TileKind } from "../share/model";
import { TileView } from "./board";
import { ERA_BOOKS, ERA_NOTE } from "./eras";
import { ScrollArea, cx } from "./kit";
import { formatRemaining, useNow } from "./media";
import { Sheet } from "./sheet";

export type GuideTopic = "basics" | GameId | "boxes";

const TOPICS: { id: GuideTopic; label: string; art: ArtId }[] = [
  { id: "basics", label: "Basics", art: "E8.basics" },
  { id: "classic", label: "Classic", art: "E8.classic" },
  { id: "quote", label: "Quote", art: "E8.quote" },
  { id: "emoji", label: "Emoji", art: "E8.emoji" },
  { id: "verse", label: "Verse", art: "E8.verse" },
  { id: "scripture-or-shakespeare", label: "Scripture or Shakespeare", art: "E8.scripture-or-shakespeare" },
  { id: "boxes", label: "Boxes & streaks", art: "E8.boxes" },
];

/** The guide: a row of topics that slides sideways, and one topic's page under it that scrolls. */
export function GuideBody({
  topic,
  practice,
  nextReset,
  onTopic,
}: {
  topic: GuideTopic;
  practice: boolean;
  nextReset?: string;
  onTopic: (topic: GuideTopic) => void;
}) {
  const topics = practice ? TOPICS.filter((item) => item.id !== "boxes") : TOPICS;
  const current = topics.find((item) => item.id === topic) ?? topics[0];
  const strip = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);

  useEffect(() => {
    strip.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: "nearest", inline: "center" });
    page.current?.scrollTo({ top: 0 });
  }, [current.id]);

  return (
    <div className="guide">
      <div className="guide-topics scroll-x" role="tablist" aria-label="Help topics" ref={strip}>
        {topics.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={current.id === item.id}
            className={cx("topic", current.id === item.id && "on")}
            data-game={item.id}
            onClick={() => onTopic(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <ScrollArea className="guide-page" innerRef={page} watch={`${current.id}:${practice}`} label={`${current.label} help`} testId="guide-page">
        <div className="guide-hero" style={{ backgroundImage: `url(${art[current.art]})` }} aria-hidden="true" />
        <h2 className="guide-title">{current.label}</h2>
        <div className="prose">{pageFor(current.id, practice, nextReset)}</div>
      </ScrollArea>
    </div>
  );
}

/** The guide over a game, and on a first visit. */
export function GuideSheet({
  topic,
  practice,
  nextReset,
  onTopic,
  onClose,
}: {
  topic: GuideTopic;
  practice: boolean;
  nextReset?: string;
  onTopic: (topic: GuideTopic) => void;
  onClose: () => void;
}) {
  return (
    <Sheet label="How to play" title="How to play" closeLabel="Close help" onClose={onClose} size="tall" className="guide-sheet" testId="guide-sheet">
      <GuideBody topic={topic} practice={practice} nextReset={nextReset} onTopic={onTopic} />
    </Sheet>
  );
}

function pageFor(topic: GuideTopic, practice: boolean, nextReset?: string): ReactNode {
  if (topic === "basics") return practice ? <PracticeBasics /> : <DailyBasics nextReset={nextReset} />;
  if (topic === "classic") return <ClassicPage />;
  if (topic === "quote") return <QuotePage />;
  if (topic === "emoji") return <EmojiPage />;
  if (topic === "verse") return <VersePage />;
  if (topic === "scripture-or-shakespeare") return <SssPage />;
  return <BoxesPage />;
}

function HowToGuess() {
  return (
    <>
      <p>
        Classic, Quote, Emoji and Verse give you <strong>6 guesses</strong>. Scripture or Shakespeare has <strong>3 rounds</strong>.
      </p>
      <p>
        Type a guess and pick from the list, or open the <strong>satchel</strong> to browse names or books. Tap one, then press <strong>Guess</strong>. A name that isn't on the list, or one you already tried, doesn't use up a guess.
      </p>
      <p>When the game ends, by solving it or after your last guess, the answer is revealed and no more guesses are accepted.</p>
    </>
  );
}

function PracticeBasics() {
  return (
    <>
      <p>Bibdle has five Bible puzzles: Classic, Quote, Emoji, Verse, and Scripture or Shakespeare. Every passage is from the King James Version.</p>
      <p>Practice as much as you like. Puzzles are past daily puzzles, nothing is saved, and there are no boxes, streaks or leaderboards here. Play the daily game on Discord.</p>
      <HowToGuess />
    </>
  );
}

function DailyBasics({ nextReset }: { nextReset?: string }) {
  return (
    <>
      <p>Bibdle has five Bible puzzles every day: Classic, Quote, Emoji, Verse, and Scripture or Shakespeare. Every passage is from the King James Version.</p>
      <BasicsClock nextReset={nextReset} />
      <p>You can play each day's puzzle once. Open a finished game again to look back at your answers.</p>
      <HowToGuess />
      <p>If a game is still open at midnight Pacific with at least one guess in it, it closes as a miss.</p>
      <p>
        <strong>Play all five every day for your best score.</strong> Finishing even one game puts you on today's scoreboard.
      </p>
    </>
  );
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
          That's {left.local} where you are.{" "}
          <span className="num">
            {left.hours}h {String(left.minutes).padStart(2, "0")}m
          </span>{" "}
          left.
        </>
      )}
    </p>
  );
}

function Key({ kind, word, children }: { kind: TileKind; word: string; children: ReactNode }) {
  return (
    <li className="key">
      <TileView cell={{ kind, label: word }} size={30} />
      <span>
        <strong>{word}.</strong> {children}
      </span>
    </li>
  );
}

const CLASSIC_RULES: { tile: string; green: string; yellow: string | null; gray: string }[] = [
  { tile: "Testament", green: "Same Testament", yellow: null, gray: "Different Testament" },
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
  { tile: "Era", green: "Same era", yellow: "One era away. The arrow shows which way", gray: "Two or more eras away. The arrow shows which way" },
  { tile: "Gender", green: "Same", yellow: null, gray: "Different" },
];

function Arrow({ way }: { way: "up" | "down" }) {
  return <img className="inline-arrow" src={art[directionCue(way).asset]} alt={way === "up" ? "Up arrow. The answer is earlier." : "Down arrow. The answer is later."} />;
}

function ClassicPage() {
  return (
    <>
      <p>
        <strong>Classic: name the Bible character.</strong> Each guess shows six tiles comparing your character with the answer.
      </p>
      <ul className="keys">
        <Key kind="match" word="Green">
          A match.
        </Key>
        <Key kind="partial" word="Yellow">
          Partly right.
        </Key>
        <Key kind="miss" word="Gray">
          A miss.
        </Key>
        <Key kind="notStated" word="Not stated">
          The King James text doesn't settle that detail for the person you guessed. It counts as gray.
        </Key>
      </ul>
      {CLASSIC_RULES.map((row) => (
        <section key={row.tile} className="rule">
          <h3>{row.tile}</h3>
          <ul className="keys keys-tight">
            <Key kind="match" word="Green">
              {row.green}
            </Key>
            {row.yellow && (
              <Key kind="partial" word="Yellow">
                {row.yellow}
              </Key>
            )}
            <Key kind="miss" word="Gray">
              {row.gray}
            </Key>
          </ul>
        </section>
      ))}
      <p>
        <strong>Arrows:</strong> on a wrong era, <Arrow way="up" /> means the answer lived earlier and <Arrow way="down" /> means later. The eras in order: Creation and early world, Patriarchs, Exodus and wilderness, Conquest and judges, United kingdom, Divided kingdom, Exile and return, Life of Jesus, Early church.
      </p>
      <p>
        <strong>Letters:</strong> before your 2nd guess, before your 4th guess and before your 5th guess, one more letter of the answer's name is shown. The last letter of the name is never shown.
      </p>
      <p>All six tiles green means you've got it.</p>
      <section className="rule">
        <h3 data-testid="eras-heading">Eras</h3>
        <p>The eras, in order, and the books where that era's story is told. A book can appear under more than one era when its story crosses eras.</p>
      </section>
      <dl className="eras">
        {ERA_BOOKS.map((era) => (
          <div key={era.era} className="era-row">
            <dt>{era.era}</dt>
            <dd>{era.books}</dd>
          </div>
        ))}
      </dl>
      <p className="fine">{ERA_NOTE}</p>
    </>
  );
}

function QuotePage() {
  return (
    <>
      <p>
        <strong>Quote: who said it?</strong> You see words a Bible character spoke, quoted exactly.
      </p>
      <p>Each guess is right or wrong.</p>
      <p>
        <strong>Hints:</strong> before guess 2, the speaker's first letter. Before guess 4, the book. Before guess 5, the chapter.
      </p>
      <p>The reveal shows the speaker and the full reference.</p>
    </>
  );
}

function EmojiPage() {
  return (
    <>
      <p>
        <strong>Emoji: who is this?</strong> A character is shown in emoji.
      </p>
      <p>You start with one emoji. Emoji not yet shown appear as ?. Each wrong guess adds another (up to 5).</p>
      <p>When all the emoji are showing, your next wrong guess unlocks a short written clue.</p>
      <p>Each guess is right or wrong. The reveal explains every emoji.</p>
      <p>Emoji is pass/fail: solve it within your 6 guesses for a green box (✓), or miss it for a red box (✗). Guess count does not change your box.</p>
    </>
  );
}

function VersePage() {
  return (
    <>
      <p>
        <strong>Verse: which book is this verse from?</strong> Each guess gets one tile and an arrow.
      </p>
      <ul className="keys">
        <Key kind="match" word="Green">
          Right book.
        </Key>
        <Key kind="partial" word="Yellow">
          Wrong book, same section.
        </Key>
        <Key kind="white" word="White outline">
          Wrong section, same Testament.
        </Key>
        <Key kind="miss" word="Gray">
          Wrong Testament.
        </Key>
      </ul>
      <p>
        <strong>Arrows:</strong> <Arrow way="up" /> means the answer comes earlier in the Bible's book order and <Arrow way="down" /> means later.
      </p>
      <p>
        <strong>Hints:</strong> after wrong guess 1, the Testament. After 2, the section. After 3, how many chapters the book has.
      </p>
      <p>The reveal shows the book, chapter and verse.</p>
    </>
  );
}

function SssPage() {
  return (
    <>
      <p>
        <strong>Scripture or Shakespeare: which is it?</strong> Three passages, one at a time. Tap Scripture or Shakespeare for each.
      </p>
      <p className="choice-sample">
        <span>
          <img src={art["B4.scripture"]} alt="" /> Scripture
        </span>
        <span>
          <img src={art["B4.shakespeare"]} alt="" /> Shakespeare
        </span>
      </p>
      <p>Every day has at least one of each.</p>
      <p>After each answer, you see whether you were right and where the passage comes from.</p>
      <p>Answers are final, and the game ends after the third passage.</p>
    </>
  );
}

const BOX_WORD: Record<BoxColor, string> = {
  green: "Green",
  yellow: "Yellow",
  orange: "Orange",
  red: "Red",
  gray: "Gray",
};

const BOX_COLORS: BoxColor[] = ["green", "yellow", "orange", "red", "gray"];

function BoxesPage() {
  return (
    <>
      <p>Each game you finish earns one box. Your five boxes make your row for the day.</p>
      <table className="box-table">
        <caption className="sr-only">Box colours by game</caption>
        <thead>
          <tr>
            <th scope="col">Box</th>
            <th scope="col">Classic, Quote, Verse</th>
            <th scope="col">Emoji</th>
            <th scope="col">Scripture or Shakespeare</th>
          </tr>
        </thead>
        <tbody>
          {BOX_COLORS.map((color) => (
            <tr key={color}>
              <th scope="row">
                <BoxFace color={color} size={28} label={BOX_WORD[color]} />
                <span>{BOX_WORD[color]}</span>
              </th>
              <td>{guessScalePhrase(color)}</td>
              <td>{emojiScalePhrase(color)}</td>
              <td>{scriptureScalePhrase(color)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>Fewer guesses in Classic, Quote and Verse, solving Emoji, and more right answers in Scripture or Shakespeare rank you higher on your server's leaderboard.</p>
      <p>Finish all five for your best score and a row with no gray.</p>
      <section className="rule">
        <h3>Streaks</h3>
        <ul className="bullets">
          <li>
            <strong>Daily streak:</strong> days in a row you finished at least one game.
          </li>
          <li>
            <strong>Full-day streak:</strong> days in a row you finished all five.
          </li>
          <li>
            <strong>Game streak:</strong> days in a row you played that game.
          </li>
          <li>
            <strong>Solve streak:</strong> days in a row you solved that game (green, yellow or orange).
          </li>
          <li>
            <strong>Perfect streak:</strong> days in a row with all 3 right in Scripture or Shakespeare.
          </li>
          <li>A streak breaks only when midnight Pacific passes without it.</li>
        </ul>
      </section>
      <p>Leaderboards and scoreboards belong to each Discord server. Your results count in every server you've played Bibdle in.</p>
    </>
  );
}
