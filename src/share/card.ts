import type { BoxColor } from "../api/types";
import { SHARE_URL } from "../config";
import type { GameId } from "../game/constants";
import { GAME_NAME } from "../game/constants";
import type { GridCell } from "./model";
import classicZones from "../assets/spec/d1-classic-zones.json";
import quoteZones from "../assets/spec/d1-quote-zones.json";
import emojiZones from "../assets/spec/d1-emoji-zones.json";
import verseZones from "../assets/spec/d1-verse-zones.json";
import sssZones from "../assets/spec/d1-scripture-or-shakespeare-zones.json";
import dayZones from "../assets/spec/d2-day-zones.json";
import pClassic from "../assets/spec/d3-practice-classic-zones.json";
import pQuote from "../assets/spec/d3-practice-quote-zones.json";
import pEmoji from "../assets/spec/d3-practice-emoji-zones.json";
import pVerse from "../assets/spec/d3-practice-verse-zones.json";
import pSss from "../assets/spec/d3-practice-scripture-or-shakespeare-zones.json";

export type ArtRef =
  | "frame"
  | "box"
  | "tile"
  | "arrow-up"
  | "arrow-down"
  | "icon"
  | "flame"
  | "streak"
  | "avatar"
  | "footer";

export interface CardModel {
  kind: "game" | "day" | "practice";
  game: GameId;
  puzzleNumber: number | null;
  datePt?: string;
  box?: BoxColor | null;
  boxes?: (BoxColor | null)[];
  result: string;
  rows: GridCell[][];
  playerName?: string;
  avatarUrl?: string | null;
  streak?: number;
  /** Guess counts aligned with the five day boxes. Used for the card's accessible name. */
  guesses?: (number | undefined)[];
}

type Rect = [number, number, number, number];
type ZoneFile = { zones_xywh_at_1200: Record<string, number[]> };

const GAME_ZONES = {
  classic: classicZones,
  quote: quoteZones,
  emoji: emojiZones,
  verse: verseZones,
  "scripture-or-shakespeare": sssZones,
} as unknown as Record<GameId, ZoneFile>;

const PRACTICE_ZONES = {
  classic: pClassic,
  quote: pQuote,
  emoji: pEmoji,
  verse: pVerse,
  "scripture-or-shakespeare": pSss,
} as unknown as Record<GameId, ZoneFile>;

const dayZoneFile = dayZones as unknown as ZoneFile;

export interface DrawOp {
  kind: "image" | "text";
  art?: ArtRef;
  box?: BoxColor | null;
  tile?: GridCell["kind"];
  text?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  font?: string;
  color?: string;
  align?: "left" | "center" | "right";
  circle?: boolean;
  wrap?: boolean;
}

const INK = "#2a2118";

function zone(file: ZoneFile, name: string): Rect {
  const raw = file.zones_xywh_at_1200[name] ?? [0, 0, 0, 0];
  return [raw[0] ?? 0, raw[1] ?? 0, raw[2] ?? 0, raw[3] ?? 0];
}

function textOp(text: string, rect: Rect, size: number, align: "left" | "center" | "right" = "left", weight = 700): DrawOp {
  const [x, y, w, h] = rect;
  return {
    kind: "text",
    text,
    x: align === "center" ? x + w / 2 : align === "right" ? x + w : x,
    y: y + h / 2,
    w,
    h,
    font: `${weight} ${size}px Fredoka, ui-rounded, sans-serif`,
    color: INK,
    align,
  };
}

function imageOp(art: ArtRef, rect: Rect, extra: Partial<DrawOp> = {}): DrawOp {
  const [x, y, w, h] = rect;
  return { kind: "image", art, x, y, w, h, ...extra };
}

function gridOps(rows: GridCell[][], rect: Rect): DrawOp[] {
  if (rows.length === 0) return [];
  const [x, y, w, h] = rect;
  const cols = Math.max(...rows.map((row) => row.length));
  const gap = 8;
  const tile = Math.min((w - gap * (cols - 1)) / cols, (h - gap * (rows.length - 1)) / rows.length, 104);
  const gridW = cols * tile + (cols - 1) * gap;
  const gridH = rows.length * tile + (rows.length - 1) * gap;
  const ox = x + (w - gridW) / 2;
  const oy = y + (h - gridH) / 2;
  const ops: DrawOp[] = [];
  rows.forEach((row, r) => {
    row.forEach((cell, c) => {
      const cx = ox + c * (tile + gap);
      const cy = oy + r * (tile + gap);
      ops.push(imageOp("tile", [cx, cy, tile, tile], { tile: cell.kind }));
      if (cell.arrow) {
        const s = tile * 0.34;
        ops.push(imageOp(cell.arrow === "up" ? "arrow-up" : "arrow-down", [cx + tile - s - 4, cy + 4, s, s]));
      }
    });
  });
  return ops;
}

/** Draw list for a 1200×1200 card. Text never includes an answer, prompt, or points. */
export function layoutCard(model: CardModel): { width: 1200; height: 1200; ops: DrawOp[] } {
  const file = model.kind === "day" ? dayZoneFile : model.kind === "practice" ? PRACTICE_ZONES[model.game] : GAME_ZONES[model.game];
  const ops: DrawOp[] = [imageOp("frame", [0, 0, 1200, 1200])];

  if (model.kind === "practice") {
    ops.push(textOp("Practice", zone(file, "practice_label"), 42, "left"));
  } else {
    const when = [model.puzzleNumber != null ? `#${model.puzzleNumber}` : "", model.datePt ?? ""].filter(Boolean).join("  ·  ");
    ops.push(textOp(when, zone(file, "number_date"), 32, "left", 600));
  }

  if (model.kind === "day") {
    const icons = zone(file, "game_icons_row");
    const slot = icons[2] / 5;
    (["classic", "quote", "emoji", "verse", "scripture-or-shakespeare"] as GameId[]).forEach((game, index) => {
      ops.push({
        kind: "image",
        art: "icon",
        text: game,
        x: icons[0] + index * slot,
        y: icons[1],
        w: slot,
        h: icons[3],
      });
    });
    const boxes = model.boxes ?? [];
    const grid = zone(file, "grid");
    const size = 128;
    const gap = 18;
    const total = boxes.length * size + (boxes.length - 1) * gap;
    const ox = grid[0] + (grid[2] - total) / 2;
    const oy = grid[1] + 40;
    boxes.forEach((box, index) => {
      ops.push(imageOp("box", [ox + index * (size + gap), oy, size, size], { box: box ?? "gray" }));
    });
    const labels = ["Classic", "Quote", "Emoji", "Verse", "Scripture or Shakespeare"];
    labels.forEach((label, index) => {
      ops.push({ ...textOp(label, [ox + index * (size + gap), oy + size + 8, size, 64], 16, "center", 600), wrap: true });
    });
  } else {
    const icon = zone(file, "game_icon");
    if (icon[2] > 0) ops.push(imageOp("icon", icon, { text: model.game }));
    const title = GAME_NAME[model.game];
    const resultRect = zone(file, "result_box");
    ops.push(imageOp("box", [resultRect[0], resultRect[1], 90, 90], { box: model.box ?? "gray" }));
    ops.push(textOp(`${title}   ${model.result}`, [resultRect[0] + 108, resultRect[1], resultRect[2] - 108, resultRect[3]], 36, "left"));
    ops.push(...gridOps(model.rows, zone(file, "grid")));
  }

  if (model.kind !== "practice") {
    const avatar = zone(file, "avatar");
    if ((model.avatarUrl || model.playerName) && avatar[2] > 0) {
      // The name rides along so the painter can draw an initial when the picture is missing or does not load.
      ops.push(imageOp("avatar", avatar, { circle: true, text: model.playerName ?? "" }));
    }
    const player = zone(file, "player_block");
    const nameX = player[0] + (avatar[2] > 0 ? avatar[2] + 36 : 16);
    if (model.playerName) {
      ops.push(textOp(model.playerName, [nameX, player[1], player[2] - (nameX - player[0]) - 24, player[3]], 32, "left"));
    }
    if (typeof model.streak === "number" && model.streak >= 1 && avatar[2] > 0) {
      // A flame and a day count over the lower right of the avatar, as on the channel image.
      const label = model.streak > 999 ? "999+" : String(model.streak);
      const h = 44;
      const w = 48 + label.length * 17;
      ops.push({
        kind: "image",
        art: "streak",
        text: label,
        x: avatar[0] + avatar[2] - 40,
        y: avatar[1] + avatar[3] - h + 8,
        w,
        h,
        font: "700 26px Fredoka, ui-rounded, sans-serif",
      });
    }
  }

  const url = zone(file, "url_text");
  ops.push(textOp(SHARE_URL.replace("https://", ""), url, 26, "left", 600));
  return { width: 1200, height: 1200, ops };
}

export function cardHasAnswer(ops: readonly DrawOp[], answer: string): boolean {
  const needle = answer.trim().toLowerCase();
  if (!needle) return false;
  return ops.some((op) => op.kind === "text" && (op.text ?? "").toLowerCase().includes(needle));
}
