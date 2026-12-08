import { useEffect, useRef } from "react";
import { art, type ArtId } from "../assets/manifest";
import e8 from "../assets/spec/e8-help-headers.json";
import type { GameId } from "../game/constants";
import { formatRemaining, useNow } from "./media";
import { directionCue } from "../share/model";
import { TileView } from "./tiles";
import { BoxFace } from "../share/BoxRow";
import { sliceStyle, IconButton } from "./chrome";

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
        <div className="help-body" role="tabpanel">
          <div className="help-hero" style={{ backgroundImage: `url(${art[tabs.find((item) => item.id === tab)?.art ?? "E8.basics"]})` }}>
            <h2
              style={{
                left: `${(safe[0] / 1200) * 100}%`,
                top: `${(safe[1] / 400) * 100}%`,
                width: `${(safe[2] / 1200) * 100}%`,
                height: `${(safe[3] / 400) * 100}%`,
              }}
            >
              {tabs.find((item) => item.id === tab)?.label}
            </h2>
          </div>
          {tab === "basics" && <Basics practice={practice} nextReset={nextReset} />}
          {tab === "classic" && <ClassicHelp />}
          {tab === "quote" && <QuoteHelp />}
          {tab === "emoji" && <EmojiHelp />}
          {tab === "verse" && <VerseHelp />}
          {tab === "scripture-or-shakespeare" && <SssHelp />}
          {tab === "boxes" && <BoxesHelp />}
        </div>
      </div>
    </div>
  );
}

function Basics({ practice, nextReset }: { practice: boolean; nextReset?: string }) {
  const now = useNow();
  const left = nextReset ? formatRemaining(nextReset, now) : null;
  if (practice) {
    return (
      <div className="prose">
        <p>Bibdle has five Bible puzzles: Classic, Quote, Emoji, Verse, and Scripture or Shakespeare. Every passage is from the King James Version.</p>
        <p>Practice as much as you like. Puzzles are past daily puzzles, nothing is saved, and there are no boxes, streaks or leaderboards here. Play the daily game on Discord.</p>
        <p>Classic, Quote, Emoji and Verse give you <strong>6 guesses</strong>. Scripture or Shakespeare has <strong>3 rounds</strong>.</p>
        <p>Type a guess and pick from the list, or open the <strong>satchel</strong> to browse names or books. Tap one, then press <strong>Guess</strong>. A name that isn't on the list, or one you already tried, doesn't use up a guess.</p>
        <p>When the game ends, by solving it or after your last guess, the answer is revealed and no more guesses are accepted.</p>
      </div>
    );
  }
  return (
    <div className="prose">
      <p>Bibdle has five Bible puzzles every day: Classic, Quote, Emoji, Verse, and Scripture or Shakespeare. Every passage is from the King James Version.</p>
      <p>
        Everyone gets the same puzzles. New puzzles arrive at midnight Pacific time.
        {left && (
          <>
            {" "}
            That's {left.local} where you are. {left.hours}h {String(left.minutes).padStart(2, "0")}m left.
          </>
        )}
      </p>
      <p>You can play each day's puzzle once. Open a finished game again to look back at your answers.</p>
      <p>Classic, Quote, Emoji and Verse give you <strong>6 guesses</strong>. Scripture or Shakespeare has <strong>3 rounds</strong>.</p>
      <p>Type a guess and pick from the list, or open the <strong>satchel</strong> to browse names or books. Tap one, then press <strong>Guess</strong>. A name that isn't on the list, or one you already tried, doesn't use up a guess.</p>
      <p>When the game ends, by solving it or after your last guess, the answer is revealed and no more guesses are accepted.</p>
      <p>If a game is still open at midnight Pacific with at least one guess in it, it closes as a miss.</p>
      <p><strong>Play all five every day for your best score.</strong> Finishing even one game puts you on today's scoreboard.</p>
    </div>
  );
}

function Swatch({ kind, word }: { kind: "match" | "partial" | "miss" | "notStated" | "white"; word: string }) {
  return (
    <span className="swatch">
      <TileView cell={{ kind, label: word }} />
    </span>
  );
}

function ClassicHelp() {
  return (
    <div className="prose">
      <p><strong>Classic: name the Bible character.</strong> Each guess shows six tiles comparing your character with the answer:</p>
      <div className="swatches">
        <Swatch kind="match" word="Match" />
        <Swatch kind="partial" word="Partial" />
        <Swatch kind="miss" word="Miss" />
        <Swatch kind="notStated" word="Not stated" />
      </div>
      <table>
        <thead>
          <tr><th>Tile</th><th>Green</th><th>Yellow</th><th>Gray</th></tr>
        </thead>
        <tbody>
          <tr><th>Testament</th><td>Same Testament</td><td>—</td><td>Different Testament</td></tr>
          <tr><th>Book (where they first appear)</th><td>Same book</td><td>Different book, same section of the Bible (Law, History, Wisdom, Prophets, Gospels, Acts and Epistles, Revelation)</td><td>Different section</td></tr>
          <tr><th>Role</th><td>Exactly the same roles</td><td>At least one role in common</td><td>No roles in common</td></tr>
          <tr><th>People (tribe or nation)</th><td>Same tribe or nation</td><td>Both are Israelites, but different tribes (or one tribe isn't stated)</td><td>Different, and not both Israelites</td></tr>
          <tr><th>Era</th><td>Same era</td><td>One era away. The arrow shows which way</td><td>Two or more eras away. The arrow shows which way</td></tr>
          <tr><th>Gender</th><td>Same</td><td>—</td><td>Different</td></tr>
        </tbody>
      </table>
      <p><strong>Arrows:</strong> on a wrong era, <img className="inline-arrow" src={art[directionCue("up").asset]} alt="Up arrow. The answer is earlier." /> means the answer lived earlier and <img className="inline-arrow" src={art[directionCue("down").asset]} alt="Down arrow. The answer is later." /> means later. The eras in order: Creation and early world, Patriarchs, Exodus and wilderness, Conquest and judges, United kingdom, Divided kingdom, Exile and return, Life of Jesus, Early church.</p>
      <p><strong>"Not stated"</strong> (gray) means the King James text doesn't settle that detail for the person you guessed.</p>
      <p><strong>Hint:</strong> after your 4th wrong guess, you see the first letter of the answer's name.</p>
      <p>All six tiles green means you've got it.</p>
    </div>
  );
}

function QuoteHelp() {
  return (
    <div className="prose">
      <p><strong>Quote: who said it?</strong> You see words a Bible character spoke, quoted exactly.</p>
      <p>Each guess is right or wrong.</p>
      <p><strong>Hints:</strong> after wrong guess 1, the book. After 2, the chapter. After 3, the speaker's first letter.</p>
      <p>The reveal shows the speaker and the full reference.</p>
    </div>
  );
}

function EmojiHelp() {
  return (
    <div className="prose">
      <p><strong>Emoji: who is this?</strong> A character is shown in emoji.</p>
      <p>You start with one emoji. Each wrong guess adds another (up to 5).</p>
      <p>When all the emoji are showing, your next wrong guess unlocks a short written clue.</p>
      <p>Each guess is right or wrong. The reveal explains every emoji.</p>
    </div>
  );
}

function VerseHelp() {
  return (
    <div className="prose">
      <p><strong>Verse: which book is this verse from?</strong> Each guess gets one tile and an arrow:</p>
      <div className="swatches">
        <Swatch kind="match" word="Right book" />
        <Swatch kind="partial" word="Same section" />
        <Swatch kind="white" word="Same Testament" />
        <Swatch kind="miss" word="Wrong Testament" />
      </div>
      <table>
        <thead><tr><th>Tile</th><th>Means</th></tr></thead>
        <tbody>
          <tr><th>Green</th><td>Right book</td></tr>
          <tr><th>Yellow</th><td>Wrong book, same section</td></tr>
          <tr><th>White outline</th><td>Wrong section, same Testament</td></tr>
          <tr><th>Gray</th><td>Wrong Testament</td></tr>
        </tbody>
      </table>
      <p><strong>Arrows:</strong> <img className="inline-arrow" src={art[directionCue("up").asset]} alt="Up arrow. The answer is earlier." /> means the answer comes earlier in the Bible's book order and <img className="inline-arrow" src={art[directionCue("down").asset]} alt="Down arrow. The answer is later." /> means later.</p>
      <p><strong>Hints:</strong> after wrong guess 1, the Testament. After 2, the section. After 3, how many chapters the book has.</p>
      <p>The reveal shows the book, chapter and verse.</p>
    </div>
  );
}

function SssHelp() {
  return (
    <div className="prose">
      <p><strong>Scripture or Shakespeare: which is it?</strong> Three passages, one at a time. Tap Scripture or Shakespeare for each.</p>
      <p className="choice-sample">
        <img src={art["B4.scripture"]} alt="" /> Scripture
        <img src={art["B4.shakespeare"]} alt="" /> Shakespeare
      </p>
      <p>Every day has at least one of each.</p>
      <p>After each answer, you see whether you were right and where the passage comes from.</p>
      <p>Answers are final, and the game ends after the third passage.</p>
    </div>
  );
}

function BoxesHelp() {
  return (
    <div className="prose">
      <p>Each game you finish earns one box. Your five boxes make your row for the day.</p>
      <div className="swatches boxes">
        <span><BoxFace color="green" /><span>Green</span></span>
        <span><BoxFace color="yellow" /><span>Yellow</span></span>
        <span><BoxFace color="orange" /><span>Orange</span></span>
        <span><BoxFace color="red" /><span>Red</span></span>
        <span><BoxFace color="gray" /><span>Gray</span></span>
      </div>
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
      </table>
      <p>Fewer guesses and more right answers rank you higher on your server's leaderboard. Finish all five for your best score and a row with no gray.</p>
      <p><strong>Streaks:</strong></p>
      <ul>
        <li><strong>Daily streak:</strong> days in a row you finished at least one game.</li>
        <li><strong>Full-day streak:</strong> days in a row you finished all five.</li>
        <li><strong>Game streak:</strong> days in a row you played that game.</li>
        <li><strong>Solve streak:</strong> days in a row you solved that game (green, yellow or orange).</li>
        <li><strong>Perfect streak:</strong> days in a row with all 3 right in Scripture or Shakespeare.</li>
        <li>A streak breaks only when midnight Pacific passes without it.</li>
      </ul>
      <p>Leaderboards and scoreboards belong to each Discord server. Your results count in every server you've played Bibdle in.</p>
    </div>
  );
}
