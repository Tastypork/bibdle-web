import type { CSSProperties } from "react";
import { art, type ArtId } from "../assets/manifest";
import e2 from "../assets/spec/e2-slices.json";
import e3 from "../assets/spec/e3-hint-cards-spec.json";
import type { HintUnlock } from "../api/types";
import { directionCue, type GridCell, type TileKind } from "../share/model";
import { sliceFrom } from "./chrome";

const TILE_SRC: Record<TileKind, ArtId> = {
  match: "C3.match",
  partial: "C3.partial",
  miss: "C3.miss",
  notStated: "C3.notStated",
  white: "C3.verseWhite",
  right: "C3b.right",
  wrong: "C3b.wrong",
};

const STATE: Record<TileKind, string> = {
  match: "Match",
  partial: "Partial",
  miss: "Miss",
  notStated: "Not stated",
  white: "Same Testament",
  right: "Right",
  wrong: "Wrong",
};

export function TileView({ cell, category }: { cell: GridCell; category?: string }) {
  const cue = cell.arrow ? directionCue(cell.arrow) : null;
  return (
    <div className="tile" role="img" aria-label={`${category ? `${category}. ` : ""}${STATE[cell.kind]}. ${cell.label ?? ""} ${cue?.spoken ?? ""}`.trim()}>
      <span className="tile-art">
        <img src={art[TILE_SRC[cell.kind]]} alt="" />
        {cue && <img className="tile-arrow" src={art[cue.asset]} alt="" />}
      </span>
      <span className="tile-caption">
        <span className="tile-state">{STATE[cell.kind]}</span>
        {cell.label && <span className="tile-value">{cell.label}</span>}
      </span>
    </div>
  );
}

const rowSlices = e2 as Record<string, { slice_insets_at_2x_ltrb: number[] }>;

export const CLASSIC_CATEGORIES = ["Testament", "Book", "Role", "People", "Era", "Gender"] as const;

export function GuessRow({
  name,
  cells,
  active = false,
  categories,
}: {
  name: string;
  cells: GridCell[];
  active?: boolean;
  categories?: readonly string[];
}) {
  const key = active ? "guess-row-frame-active" : "guess-row-frame";
  const src = active ? art["E2.guess-row-frame-active"] : art["E2.guess-row-frame"];
  return (
    <li className="guess-row" style={sliceFrom(rowSlices[key].slice_insets_at_2x_ltrb, src)}>
      <span className="guess-name">{name}</span>
      <div className={`tiles tiles-${cells.length}`}>
        {cells.map((cell, index) => {
          const category = categories?.[index];
          return (
            <div key={`${name}-${index}`} className="tile-stack">
              {category && <span className="tile-cat">{category}</span>}
              <TileView cell={cell} category={category} />
            </div>
          );
        })}
      </div>
    </li>
  );
}

/** Server-sent Classic mask. "_" is still hidden. This does not know the answer. */
export function LetterMask({ pattern }: { pattern: string }) {
  const spoken = pattern
    .split("")
    .map((ch) => (ch === "_" ? "blank" : ch === " " ? "space" : ch))
    .join(" ");
  return (
    <p className="letter-mask" data-testid="letter-mask" aria-label={`Revealed letters: ${spoken}`}>
      {Array.from(pattern).map((ch, index) => (
        <span key={index} className={ch === "_" ? "letter-blank" : "letter-shown"}>
          {ch === " " ? "\u00a0" : ch}
        </span>
      ))}
    </p>
  );
}

const HINT_ART: Record<Exclude<HintUnlock["id"], "letters">, ArtId> = {
  book: "E3.book",
  chapter: "E3.chapter",
  first_letter: "E3.first-letter",
  testament: "E3.testament",
  section: "E3.section",
  chapter_count: "E3.chapter-count",
  written: "E3.written-hint",
};

const hintSpec = e3 as Record<string, { text_area_xywh: number[] }>;

export function HintList({ hints }: { hints: HintUnlock[] }) {
  const cards = hints.filter((hint): hint is HintUnlock & { id: Exclude<HintUnlock["id"], "letters"> } => hint.id !== "letters");
  if (cards.length === 0) return null;
  return (
    <ul className="hints">
      {cards.map((hint) => {
        const fileKey = hint.id === "first_letter" ? "first-letter" : hint.id === "chapter_count" ? "chapter-count" : hint.id === "written" ? "written-hint" : hint.id;
        const area = hintSpec[fileKey]?.text_area_xywh ?? [198, 38, 276, 232];
        const style: CSSProperties = {
          left: `${(area[0] / 512) * 100}%`,
          top: `${(area[1] / 320) * 100}%`,
          width: `${(area[2] / 512) * 100}%`,
          height: `${(area[3] / 320) * 100}%`,
        };
        return (
          <li key={hint.id} className="hint-card" style={{ backgroundImage: `url(${art[HINT_ART[hint.id]]})` }}>
            <p style={style}>
              <span className="hint-label">{hint.label}</span>
              <span className="hint-value">{hint.value}</span>
            </p>
          </li>
        );
      })}
    </ul>
  );
}
