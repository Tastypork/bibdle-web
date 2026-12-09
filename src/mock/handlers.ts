import { http, HttpResponse } from "msw";
import type { AuthResponse, DayResponse, GameState } from "../api/types";
import { GAME_IDS, isGameId, type GameId } from "../game/constants";
import { BOOKS } from "./books";
import { publicCharacters } from "./characters";
import { appendGuess, loadPuzzle, MockError, project, readGuessInput, serverEntry, type GuessInput } from "./engine";

/** 1×1 PNG generated in memory. Not a portrait file in the repo. */
const PORTRAIT_PNG = Uint8Array.from(
  atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="),
  (char) => char.charCodeAt(0),
);

function portraitResponse() {
  return new HttpResponse(PORTRAIT_PNG, {
    headers: { "Content-Type": "image/png", "Cache-Control": "private, no-store" },
  });
}
import { dailyPuzzleId, practicePool } from "./puzzles";

interface Player {
  token: string;
  user: NonNullable<AuthResponse["user"]>;
  helpSeenAt: string | null;
  games: Partial<Record<GameId, GuessInput[]>>;
}

const players = new Map<string, Player>();

/**
 * A real Discord avatar is on another origin. Keeping the mock there too means the card export
 * is tested the way it runs in the Activity. Tests can point `?mock_avatar=` at their own server.
 */
function mockAvatar(): string {
  const fromUrl = typeof location === "undefined" ? null : new URLSearchParams(location.search).get("mock_avatar");
  return fromUrl || "https://cdn.discordapp.com/embed/avatars/0.png";
}

function playerFor(token: string): Player {
  let player = players.get(token);
  if (!player) {
    player = {
      token,
      user: {
        id: "user-demo",
        global_name: "Demo Shepherd",
        avatar_url: mockAvatar(),
      },
      helpSeenAt: null,
      games: {},
    };
    players.set(token, player);
  }
  return player;
}

function bearer(request: Request): string | null {
  const header = request.headers.get("Authorization") ?? "";
  const match = /^Bearer\s+(.+)$/.exec(header);
  return match?.[1] ?? null;
}

function requirePlayer(request: Request): Player {
  const token = bearer(request);
  if (!token || !players.has(token)) throw new MockError(401, "unauthorized", "Sign in from Discord to play today's puzzles.");
  return players.get(token)!;
}

function laParts(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const bag: Record<string, string> = {};
  for (const part of parts) bag[part.type] = part.value;
  const hour = Number(bag.hour) % 24;
  return { date: `${bag.year}-${bag.month}-${bag.day}`, hour, minute: Number(bag.minute), second: Number(bag.second) };
}

function nextReset(now = new Date()): string {
  const part = laParts(now);
  const passed = part.hour * 3600 + part.minute * 60 + part.second;
  return new Date(now.getTime() + (24 * 3600 - passed) * 1000).toISOString();
}

function guildOk(url: URL, body?: { guild_id?: string }) {
  const guild = url.searchParams.get("guild_id") || body?.guild_id || "";
  if (guild === "forbidden") throw new MockError(403, "not_member", "Join this server to play on its board.");
}

function fail(error: unknown) {
  if (error instanceof MockError) {
    return HttpResponse.json({ error: { code: error.code, message: error.message } }, { status: error.status });
  }
  return HttpResponse.json({ error: { code: "not_found", message: "Something went wrong." } }, { status: 500 });
}

function asInput(value: unknown): GuessInput {
  return readGuessInput(value);
}

function dailyView(player: Player, game: GameId): GameState {
  const puzzle = loadPuzzle(dailyPuzzleId(game));
  const view = project(puzzle, player.games[game] ?? []);
  view.puzzle_number = 7;
  view.entries = view.entries.map(serverEntry);
  return view;
}

export const handlers = [
  http.post("/api/auth/discord", async ({ request }) => {
    try {
      const body = (await request.json()) as { code?: string };
      if (!body.code) throw new MockError(401, "unauthorized", "Missing Discord code.");
      const token = `session-${body.code}`;
      const player = playerFor(token);
      const response: AuthResponse = {
        access_token: `access-${body.code}`,
        session_token: token,
        expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        user: player.user,
      };
      return HttpResponse.json(response);
    } catch (error) {
      return fail(error);
    }
  }),

  http.get("/api/day", ({ request }) => {
    try {
      const url = new URL(request.url);
      const player = requirePlayer(request);
      guildOk(url);
      const part = laParts();
      const games = {} as DayResponse["games"];
      for (const game of GAME_IDS) {
        const view = dailyView(player, game);
        games[game] = {
          status: view.status,
          ...(view.entries.length ? { guesses_used: view.entries.length } : {}),
          ...(view.box ? { box: view.box } : {}),
        };
      }
      const body: DayResponse = {
        puzzle_number: 7,
        date_pt: part.date,
        next_reset_at: nextReset(),
        games,
        help_seen_at: player.helpSeenAt,
      };
      return HttpResponse.json(body);
    } catch (error) {
      return fail(error);
    }
  }),

  http.post("/api/help-seen", ({ request }) => {
    try {
      const player = requirePlayer(request);
      player.helpSeenAt = new Date().toISOString();
      return HttpResponse.json({ help_seen_at: player.helpSeenAt });
    } catch (error) {
      return fail(error);
    }
  }),

  http.get("/api/guess-list", () =>
    HttpResponse.json(
      {
        characters: { hash: "mock-characters-v1", url: "/api/guess-list/mock-characters-v1" },
        books: { hash: "mock-books-v1", url: "/api/guess-list/mock-books-v1" },
      },
      { headers: { "Cache-Control": "public, max-age=60" } },
    ),
  ),

  http.get("/api/guess-list/:hash", ({ params }) => {
    const hash = String(params.hash);
    if (hash === "mock-characters-v1") {
      return HttpResponse.json(publicCharacters(), {
        headers: { "Cache-Control": "public, max-age=31536000, immutable" },
      });
    }
    if (hash === "mock-books-v1") {
      return HttpResponse.json(BOOKS, {
        headers: { "Cache-Control": "public, max-age=31536000, immutable" },
      });
    }
    return HttpResponse.json({ error: { code: "not_found", message: "Unknown guess list." } }, { status: 404 });
  }),

  http.get("/api/game/:game", ({ request, params }) => {
    try {
      const game = String(params.game);
      if (!isGameId(game)) throw new MockError(404, "not_found", "No puzzle today.");
      const url = new URL(request.url);
      const player = requirePlayer(request);
      guildOk(url);
      return HttpResponse.json(dailyView(player, game));
    } catch (error) {
      return fail(error);
    }
  }),

  http.post("/api/game/:game/guess", async ({ request, params }) => {
    try {
      const game = String(params.game);
      if (!isGameId(game)) throw new MockError(404, "not_found", "No puzzle today.");
      const body = (await request.json()) as GuessInput & { index?: number; guild_id?: string };
      const url = new URL(request.url);
      const player = requirePlayer(request);
      guildOk(url, body);
      const current = player.games[game] ?? [];
      const next = appendGuess(loadPuzzle(dailyPuzzleId(game)), current, asInput(body), body.index ?? current.length);
      player.games[game] = next;
      return HttpResponse.json(dailyView(player, game));
    } catch (error) {
      return fail(error);
    }
  }),

  http.post("/api/practice/:game/next", async ({ request, params }) => {
    try {
      const game = String(params.game);
      if (!isGameId(game)) throw new MockError(404, "not_found", "That game is not available.");
      const body = (await request.json()) as { seen_ids?: string[] };
      const seen = new Set((body.seen_ids ?? []).slice(0, 500));
      const pool = practicePool(game);
      const unseen = pool.filter((puzzle) => !seen.has(puzzle.id));
      const puzzle = (unseen.length > 0 ? unseen : pool)[0];
      if (!puzzle) throw new MockError(404, "not_found", "No puzzle today.");
      const view = project(puzzle, []);
      return HttpResponse.json({
        practice_id: puzzle.id,
        prompt: view.prompt,
        max_guesses: view.max_guesses,
        ...(view.name_letters ? { name_letters: view.name_letters } : {}),
        ...(view.trivia ? { trivia: view.trivia } : {}),
      });
    } catch (error) {
      return fail(error);
    }
  }),

  http.post("/api/practice/:game/guess", async ({ request, params }) => {
    try {
      const game = String(params.game);
      if (!isGameId(game)) throw new MockError(404, "not_found", "That game is not available.");
      const body = (await request.json()) as {
        practice_id?: string;
        entries?: GuessInput[];
        guess?: GuessInput;
      };
      const puzzle = loadPuzzle(body.practice_id ?? "");
      if (puzzle.game !== game || !puzzle.id.startsWith("px-")) throw new MockError(404, "not_found", "That practice puzzle is not available.");
      const prior = (body.entries ?? []).map(asInput);
      project(puzzle, prior);
      const inputs = appendGuess(puzzle, prior, asInput(body.guess), prior.length);
      const view = project(puzzle, inputs);
      return HttpResponse.json({
        entries: view.entries.map(serverEntry),
        hints_unlocked: view.hints_unlocked,
        name_letters: view.name_letters ?? null,
        trivia: view.trivia ?? null,
        status: view.status,
        reveal: view.reveal,
        prompt: view.prompt,
        box: view.box,
        result: view.result,
        max_guesses: view.max_guesses,
        practice_id: puzzle.id,
      });
    } catch (error) {
      return fail(error);
    }
  }),

  http.get("/api/game/:game/portrait", ({ request, params }) => {
    try {
      const game = String(params.game);
      if (!isGameId(game) || (game !== "classic" && game !== "quote" && game !== "emoji")) {
        throw new MockError(404, "not_found", "No portrait.");
      }
      const player = requirePlayer(request);
      const view = dailyView(player, game);
      if (view.status !== "finished" || !view.reveal?.portrait_url) throw new MockError(404, "not_found", "No portrait.");
      return portraitResponse();
    } catch (error) {
      return fail(error);
    }
  }),

  http.get("/api/practice/:game/portrait", ({ request, params }) => {
    try {
      const game = String(params.game);
      const practiceId = new URL(request.url).searchParams.get("practice_id") ?? "";
      const puzzle = loadPuzzle(practiceId);
      if (!isGameId(game) || puzzle.game !== game || !puzzle.id.startsWith("px-")) {
        throw new MockError(404, "not_found", "No portrait.");
      }
      if (puzzle.game !== "classic" && puzzle.game !== "quote" && puzzle.game !== "emoji") {
        throw new MockError(404, "not_found", "No portrait.");
      }
      return portraitResponse();
    } catch (error) {
      return fail(error);
    }
  }),

  http.post("/api/share", async ({ request }) => {
    try {
      requirePlayer(request);
      const form = await request.formData();
      const guild = String(form.get("guild_id") ?? "");
      if (!guild) throw new MockError(400, "no_guild", "Sharing to a channel works in a server.");
      if (guild === "forbidden") throw new MockError(403, "not_member", "Join this server to share there.");
      const image = form.get("image");
      if (!(image instanceof File)) throw new MockError(400, "invalid_guess", "Attach a PNG card.");
      if (image.size > 4 * 1024 * 1024) throw new MockError(400, "invalid_guess", "The card must be 4 MB or smaller.");
      if (image.type && image.type !== "image/png") throw new MockError(400, "invalid_guess", "The card must be a PNG.");
      const target = String(form.get("game") ?? "");
      if (target !== "day" && !isGameId(target)) throw new MockError(404, "not_found", "Unknown share target.");
      return HttpResponse.json({ message_id: "mock-message-1" });
    } catch (error) {
      return fail(error);
    }
  }),
];
