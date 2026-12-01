import type { CSSProperties } from "react";
import { art, type ArtId } from "../assets/manifest";
import e2 from "../assets/spec/e2-slices.json";
import e3 from "../assets/spec/e3-hint-cards-spec.json";
import type { HintUnlock } from "../api/types";
import type { GridCell, TileKind } from "../share/model";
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

export function TileView({ cell }: { cell: GridCell }) {
  const arrow = cell.arrow === "up" ? "Answer is earlier." : cell.arrow === "down" ? "Answer is later." : "";
  return (
    <div className="tile" role="img" aria-label={`${STATE[cell.kind]}. ${cell.label ?? ""} ${arrow}`.trim()}>
      <span className="tile-art">
        <img src={art[TILE_SRC[cell.kind]]} alt="" />
        {cell.arrow && (
          <img className="tile-arrow" src={cell.arrow === "up" ? art["C4.earlier"] : art["C4.later"]} alt="" />
        )}
      </span>
      <span className="tile-caption">
        <span className="tile-state">{STATE[cell.kind]}</span>
        {cell.label && <span className="tile-value">{cell.label}</span>}
      </span>
    </div>
  );
}

const rowSlices = e2 as Record<string, { slice_insets_at_2x_ltrb: number[] }>;

export function GuessRow({ name, cells, active = false }: { name: string; cells: GridCell[]; active?: boolean }) {
  const key = active ? "guess-row-frame-active" : "guess-row-frame";
  const src = active ? art["E2.guess-row-frame-active"] : art["E2.guess-row-frame"];
  return (
    <li className="guess-row" style={sliceFrom(rowSlices[key].slice_insets_at_2x_ltrb, src)}>
      <span className="guess-name">{name}</span>
      <div className={`tiles tiles-${cells.length}`}>
        {cells.map((cell, index) => (
          <TileView key={`${name}-${index}`} cell={cell} />
        ))}
      </div>
    </li>
  );
}

const HINT_ART: Record<HintUnlock["id"], ArtId> = {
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
  if (hints.length === 0) return null;
  return (
    <ul className="hints">
      {hints.map((hint) => {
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
