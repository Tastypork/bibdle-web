import { art, type ArtId } from "../assets/manifest";
import type { BoxColor } from "../api/types";
import type { GameId } from "../game/constants";
import type { DrawOp } from "./card";
import { directionCue, type TileKind } from "./model";

const TILE_ART: Record<TileKind, ArtId> = {
  match: "C3.match",
  partial: "C3.partial",
  miss: "C3.miss",
  notStated: "C3.notStated",
  white: "C3.verseWhite",
  right: "C3b.right",
  wrong: "C3b.wrong",
};

const BOX_ART: Record<BoxColor, ArtId> = {
  green: "C1.green",
  yellow: "C1.yellow",
  orange: "C1.orange",
  red: "C1.red",
  gray: "C1.gray",
};

const FRAME_ART: Record<string, ArtId> = {
  "game:classic": "D1.classic",
  "game:quote": "D1.quote",
  "game:emoji": "D1.emoji",
  "game:verse": "D1.verse",
  "game:scripture-or-shakespeare": "D1.scripture-or-shakespeare",
  "practice:classic": "D3.classic",
  "practice:quote": "D3.quote",
  "practice:emoji": "D3.emoji",
  "practice:verse": "D3.verse",
  "practice:scripture-or-shakespeare": "D3.scripture-or-shakespeare",
  day: "D2.day",
};

const ICON_ART: Record<GameId, ArtId> = {
  classic: "B1.classic.512",
  quote: "B1.quote.512",
  emoji: "B1.emoji.512",
  verse: "B1.verse.512",
  "scripture-or-shakespeare": "B1.scripture-or-shakespeare.512",
};

export function frameArt(kind: "game" | "day" | "practice", game: GameId): ArtId {
  if (kind === "day") return FRAME_ART.day;
  return FRAME_ART[`${kind}:${game}`];
}

const imageCache = new Map<string, Promise<CanvasImageSource>>();

export function loadImage(src: string): Promise<CanvasImageSource> {
  const cached = imageCache.get(src);
  if (cached) return cached;
  const pending = new Promise<CanvasImageSource>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Image failed: ${src}`));
    image.src = src;
  });
  imageCache.set(src, pending);
  return pending;
}

function sourceFor(op: DrawOp, frame: ArtId, avatarUrl?: string | null): string | null {
  if (op.art === "frame") return art[frame];
  if (op.art === "tile" && op.tile) return art[TILE_ART[op.tile]];
  if (op.art === "box") return art[BOX_ART[op.box ?? "gray"]];
  if (op.art === "arrow-up") return art[directionCue("up").asset];
  if (op.art === "arrow-down") return art[directionCue("down").asset];
  if (op.art === "flame") return art["D4.flame"];
  if (op.art === "footer") return art["A2b.footer"];
  if (op.art === "icon" && op.text && op.text in ICON_ART) return art[ICON_ART[op.text as GameId]];
  if (op.art === "avatar") return avatarUrl ?? null;
  return null;
}

export async function paintCard(
  canvas: HTMLCanvasElement,
  ops: readonly DrawOp[],
  frame: ArtId,
  avatarUrl?: string | null,
): Promise<void> {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  canvas.width = 1200;
  canvas.height = 1200;
  ctx.clearRect(0, 0, 1200, 1200);
  for (const op of ops) {
    if (op.kind === "image") {
      const src = sourceFor(op, frame, avatarUrl);
      if (!src) continue;
      const image = await loadImage(src);
      ctx.save();
      if (op.circle) {
        ctx.beginPath();
        ctx.arc(op.x + op.w / 2, op.y + op.h / 2, Math.min(op.w, op.h) / 2, 0, Math.PI * 2);
        ctx.clip();
      }
      ctx.drawImage(image, op.x, op.y, op.w, op.h);
      ctx.restore();
    } else if (op.text) {
      paintText(ctx, op);
    }
  }
}

function paintText(ctx: CanvasRenderingContext2D, op: DrawOp) {
  ctx.save();
  ctx.font = op.font ?? "600 28px sans-serif";
  ctx.fillStyle = op.color ?? "#2a2118";
  ctx.textAlign = op.align ?? "left";
  if (!op.wrap) {
    ctx.textBaseline = "middle";
    ctx.fillText(op.text ?? "", op.x, op.y, op.w);
    ctx.restore();
    return;
  }
  const words = (op.text ?? "").split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(trial).width > op.w) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  const size = Number(/(\d+)px/.exec(op.font ?? "")?.[1] ?? 16);
  const lineHeight = size * 1.15;
  ctx.textBaseline = "top";
  let y = op.y - (lines.length * lineHeight) / 2;
  for (const row of lines) {
    ctx.fillText(row, op.x, y);
    y += lineHeight;
  }
  ctx.restore();
}

export async function renderCardBlob(
  ops: readonly DrawOp[],
  frame: ArtId,
  avatarUrl?: string | null,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  await paintCard(canvas, ops, frame, avatarUrl);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Could not encode the card");
  return blob;
}
