import type { BoxColor } from "../api/types";
import { art } from "../assets/manifest";
import { GAME_IDS, GAME_NAME } from "../game/constants";
import { squareLabel } from "./model";
import c6 from "../assets/spec/c6-row-frame-spec.json";

const BOX_SRC: Record<BoxColor, string> = {
  green: art["C1.green"],
  yellow: art["C1.yellow"],
  orange: art["C1.orange"],
  red: art["C1.red"],
  gray: art["C1.gray"],
};

const BOX_WORD: Record<BoxColor, string> = {
  green: "Green",
  yellow: "Yellow",
  orange: "Orange",
  red: "Red",
  gray: "Gray, not played",
};

export function BoxFace({ color, size = 48, label = "" }: { color: BoxColor; size?: number; label?: string }) {
  return <img className="box-face" src={BOX_SRC[color]} width={size} height={size} alt={label} />;
}

export function BoxRow({
  boxes,
  gold = false,
  label = "Today's five games",
  guesses,
  results,
}: {
  boxes: (BoxColor | null)[];
  gold?: boolean;
  label?: string;
  /** Guess counts in game order, when the day payload has them. */
  guesses?: (number | undefined)[];
  /** Exact result strings, such as "5/6", when this page already knows them. */
  results?: (string | undefined)[];
}) {
  const cells = GAME_IDS.map((id, index) => ({ id, color: boxes[index] ?? "gray", index }));
  const row = (
    <ol className="box-row" aria-label={label}>
      {cells.map((cell) => (
        <li key={cell.id}>
          <BoxFace color={cell.color} label={squareLabel(cell.id, cell.color, guesses?.[cell.index], results?.[cell.index])} />
          <span className="box-caption" aria-hidden="true">
            <span className="box-game">{GAME_NAME[cell.id] === "Scripture or Shakespeare" ? "S/S" : GAME_NAME[cell.id]}</span>
            <span className="box-state">{BOX_WORD[cell.color]}</span>
          </span>
        </li>
      ))}
    </ol>
  );
  if (!gold) return row;
  const opening = c6.transparent_opening_at_2x_xywh;
  return (
    <div className="gold-row" style={{ backgroundImage: `url(${art["C6.frame"]})`, aspectRatio: `${c6.size_at_2x[0]} / ${c6.size_at_2x[1]}` }}>
      <div
        className="gold-row-opening"
        style={{
          left: `${(opening[0] / c6.size_at_2x[0]) * 100}%`,
          top: `${(opening[1] / c6.size_at_2x[1]) * 100}%`,
          width: `${(opening[2] / c6.size_at_2x[0]) * 100}%`,
          height: `${(opening[3] / c6.size_at_2x[1]) * 100}%`,
        }}
      >
        {row}
      </div>
    </div>
  );
}
