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

/**
 * Every image is requested with CORS. A cross-origin image drawn without it
 * (a Discord avatar) taints the canvas, and the card can then never be exported.
 * A failed load is dropped from the cache so a retry asks again.
 */
export function loadImage(src: string): Promise<CanvasImageSource> {
  const cached = imageCache.get(src);
  if (cached) return cached;
  const pending = new Promise<CanvasImageSource>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("An image for the card did not load."));
    image.src = src;
  });
  imageCache.set(src, pending);
  pending.catch(() => {
    if (imageCache.get(src) === pending) imageCache.delete(src);
  });
  return pending;
}

const FONT_WAIT_MS = 2500;

/** Wait for the card's fonts so no text is painted in a fallback face. Gives up quietly after a short wait. */
async function fontsReady(ops: readonly DrawOp[]): Promise<void> {
  const fonts = typeof document !== "undefined" ? document.fonts : undefined;
  if (!fonts?.load) return;
  const wanted = [...new Set(ops.filter((op) => op.font).map((op) => op.font as string))];
  if (wanted.length === 0) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, FONT_WAIT_MS);
  });
  const loaded = Promise.all(wanted.map((font) => fonts.load(font))).then(
    () => undefined,
    () => undefined,
  );
  await Promise.race([loaded, timeout]);
  if (timer) clearTimeout(timer);
}

const DISC_COLORS = ["#7a5c3a", "#4f6b4a", "#5b5a86", "#8a4f4f", "#3f6b78", "#7a6a2f"] as const;

/** The first letter or digit of a name, upper case. "?" when there is none. */
export function avatarInitial(name: string | null | undefined): string {
  const match = /[\p{L}\p{N}]/u.exec(name ?? "");
  return match ? match[0].toUpperCase() : "?";
}

export function avatarDiscColor(name: string | null | undefined): string {
  let hash = 0;
  for (const char of name ?? "") hash = (Math.imul(hash, 33) + char.charCodeAt(0)) >>> 0;
  return DISC_COLORS[hash % DISC_COLORS.length];
}

/** Stands in for an avatar that is missing or did not load. */
function paintInitialDisc(ctx: CanvasRenderingContext2D, op: DrawOp) {
  const radius = Math.min(op.w, op.h) / 2;
  const cx = op.x + op.w / 2;
  const cy = op.y + op.h / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = avatarDiscColor(op.text);
  ctx.fill();
  ctx.fillStyle = "#fbf3df";
  ctx.font = `700 ${Math.round(radius * 1.05)}px Fredoka, ui-rounded, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(avatarInitial(op.text), cx, cy + radius * 0.06);
  ctx.restore();
}

/** The streak badge: a dark pill with a paper ring, a flame, and the day count. */
async function paintStreakBadge(ctx: CanvasRenderingContext2D, op: DrawOp) {
  const radius = op.h / 2;
  ctx.save();
  ctx.beginPath();
  // A pill from two half circles. Older WebViews have no roundRect.
  ctx.arc(op.x + radius, op.y + radius, radius, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.arc(op.x + op.w - radius, op.y + radius, radius, (Math.PI * 3) / 2, Math.PI / 2);
  ctx.closePath();
  ctx.fillStyle = "#1a1428";
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#f1f1db";
  ctx.stroke();
  const flame = await loadImage(art["D4.flame"]).catch(() => null);
  const size = op.h - 10;
  if (flame) ctx.drawImage(flame, op.x + 7, op.y + 4, size, size);
  ctx.fillStyle = "#f4ead2";
  ctx.font = op.font ?? "700 26px sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(op.text ?? "", op.x + 9 + size, op.y + op.h / 2 + 1);
  ctx.restore();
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
  scale = 1,
): Promise<void> {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  await fontsReady(ops);
  canvas.width = Math.round(1200 * scale);
  canvas.height = Math.round(1200 * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, 1200, 1200);
  for (const op of ops) {
    if (op.kind === "image") {
      if (op.art === "streak") {
        await paintStreakBadge(ctx, op);
        continue;
      }
      const src = sourceFor(op, frame, avatarUrl);
      if (op.art === "avatar") {
        // The avatar is the one image that comes from outside the app. It must never fail the card.
        const picture = src ? await loadImage(src).catch(() => null) : null;
        if (!picture) {
          paintInitialDisc(ctx, op);
          continue;
        }
        ctx.save();
        ctx.beginPath();
        ctx.arc(op.x + op.w / 2, op.y + op.h / 2, Math.min(op.w, op.h) / 2, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(picture, op.x, op.y, op.w, op.h);
        ctx.restore();
        continue;
      }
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

/** The server accepts a share image up to 4 MB. Stay under it with room to spare. */
export const CARD_BYTE_LIMIT = 3_500_000;
const CARD_SCALES = [1, 0.75, 0.5] as const;

function encode(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    try {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not encode the card"))), "image/png");
    } catch (error) {
      // A tainted canvas throws here instead of calling back.
      reject(error instanceof Error ? error : new Error("Could not encode the card"));
    }
  });
}

async function renderAt(
  ops: readonly DrawOp[],
  frame: ArtId,
  avatarUrl: string | null | undefined,
  scale: number,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  await paintCard(canvas, ops, frame, avatarUrl, scale);
  try {
    return await encode(canvas);
  } catch (error) {
    if (!avatarUrl) throw error;
    // The avatar is the only image that can taint the canvas. Paint again with the initial disc.
    await paintCard(canvas, ops, frame, null, scale);
    return encode(canvas);
  }
}

export async function renderCardBlob(
  ops: readonly DrawOp[],
  frame: ArtId,
  avatarUrl?: string | null,
): Promise<Blob> {
  let blob = await renderAt(ops, frame, avatarUrl, CARD_SCALES[0]);
  for (const scale of CARD_SCALES.slice(1)) {
    if (blob.size <= CARD_BYTE_LIMIT) break;
    blob = await renderAt(ops, frame, avatarUrl, scale);
  }
  return blob;
}
