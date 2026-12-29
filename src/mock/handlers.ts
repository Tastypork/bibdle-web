import { http, HttpResponse } from "msw";
import type { AuthResponse, BoardRow, BoxColor, DayResponse, GameState } from "../api/types";
import { GAME_IDS, isGameId, type GameId } from "../game/constants";
import { BOOKS } from "./books";
import { publicCharacters } from "./characters";
import { appendGuess, loadPuzzle, MockError, project, readGuessInput, serverEntry, type GuessInput } from "./engine";

/** A drawn stand-in made in memory. Not a portrait file in the repo. */
const PORTRAIT_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">' +
  '<rect width="200" height="200" fill="#bcd6e6"/>' +
  '<path d="M0 150q50-26 100-10t100-8v68H0z" fill="#9cc177"/>' +
  '<path d="M52 200c0-44 20-66 48-66s48 22 48 66z" fill="#5d7fb0" stroke="#231a12" stroke-width="4"/>' +
  '<circle cx="100" cy="92" r="36" fill="#e9c9a4" stroke="#231a12" stroke-width="4"/>' +
  '<path d="M64 88c0-26 16-40 36-40s36 14 36 40c-12-14-24-20-36-20s-24 6-36 20z" fill="#6e461e" stroke="#231a12" stroke-width="4" stroke-linejoin="round"/>' +
  "</svg>";

function portraitResponse() {
  return new HttpResponse(PORTRAIT_SVG, {
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "private, no-store" },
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

/** The demo player arrives with a streak. Finishing a game today adds today to it. */
const MOCK_STREAK = 4;

function mockStreak(player: Player): number {
  const fromUrl = typeof location === "undefined" ? null : new URLSearchParams(location.search).get("mock_streak");
  const base = fromUrl !== null && Number.isFinite(Number(fromUrl)) ? Math.max(0, Math.floor(Number(fromUrl))) : MOCK_STREAK;
  const finishedToday = GAME_IDS.some((game) => dailyView(player, game).status === "finished");
  return base + (finishedToday ? 1 : 0);
}

/** Made-up players for the boards. None of them is a real account. */
const DEMO_ROWS: { id: string; name: string; avatar: string | null; boxes: BoxColor[]; streak: number; days: number; progress?: GameId[] }[] = [
  { id: "demo-01", name: "Mara Quill", avatar: "https://cdn.discordapp.com/embed/avatars/1.png", boxes: ["green", "yellow", "green", "yellow", "green"], streak: 31, days: 7 },
  { id: "demo-02", name: "Tobias Reed", avatar: null, boxes: ["yellow", "green", "green", "green", "yellow"], streak: 12, days: 7 },
  { id: "demo-03", name: "Juniper Vale", avatar: "https://cdn.discordapp.com/embed/avatars/2.png", boxes: ["yellow", "yellow", "green", "yellow", "green"], streak: 9, days: 6 },
  { id: "demo-04", name: "Ansel Brook", avatar: null, boxes: ["orange", "yellow", "red", "green", "yellow"], streak: 3, days: 6 },
  { id: "demo-05", name: "Wren Hollis", avatar: "https://cdn.discordapp.com/embed/avatars/3.png", boxes: ["green", "red", "green", "gray", "gray"], streak: 22, days: 5, progress: ["verse"] },
  { id: "demo-06", name: "Odette Finch", avatar: null, boxes: ["orange", "orange", "gray", "gray", "gray"], streak: 2, days: 4 },
  { id: "demo-07", name: "Silas Marsh", avatar: null, boxes: ["red", "yellow", "gray", "gray", "gray"], streak: 0, days: 4, progress: ["emoji"] },
  { id: "demo-08", name: "Calla Thorn", avatar: "https://cdn.discordapp.com/embed/avatars/4.png", boxes: ["yellow", "gray", "gray", "gray", "gray"], streak: 6, days: 3 },
  { id: "demo-09", name: "Ezra Pine", avatar: null, boxes: ["red", "gray", "gray", "gray", "gray"], streak: 1, days: 2 },
  { id: "demo-10", name: "Bartholomew Nightingale-Ashworth", avatar: null, boxes: ["gray", "gray", "gray", "gray", "gray"], streak: 0, days: 1, progress: ["classic"] },
];

const BOX_WORTH: Record<BoxColor, number> = { green: 4, yellow: 3, orange: 2, red: 1, gray: 0 };

/** Emoji is pass/fail: a green box is 3, a miss is 0. Other games keep the guess-scale worth. */
function boxWorth(game: GameId, box: BoxColor): number {
  if (game === "emoji") return box === "green" ? 3 : 0;
  return BOX_WORTH[box];
}

function boardRows(player: Player, period: string): BoardRow[] {
  const mine: BoxColor[] = [];
  const progress: GameId[] = [];
  for (const game of GAME_IDS) {
    const view = dailyView(player, game);
    mine.push(view.status === "finished" ? view.box ?? "gray" : "gray");
    if (view.status === "in_progress") progress.push(game);
  }
  const daysInPeriod = period === "week" ? 7 : period === "month" ? 30 : undefined;
  const everyone = [
    ...DEMO_ROWS.map((row) => ({ ...row, progress: row.progress ?? [] })),
    { id: player.user.id, name: player.user.global_name ?? "You", avatar: player.user.avatar_url, boxes: mine, streak: mockStreak(player), days: 5, progress },
  ];
  const listed = period === "today" ? everyone.filter((row) => row.boxes.some((box) => box !== "gray") || row.progress.length > 0) : everyone;
  const worth = (row: (typeof everyone)[number]) =>
    row.boxes.reduce((sum, box, index) => {
      const game = GAME_IDS[index];
      return sum + (game ? boxWorth(game, box) : 0);
    }, 0) + (period === "today" ? 0 : row.days * 3);
  return listed
    .sort((a, b) => worth(b) - worth(a) || a.name.localeCompare(b.name))
    .map((row, index) => ({
      rank: index + 1,
      player: { discord_user_id: row.id, display_name: row.name, avatar: row.avatar },
      boxes: row.boxes,
      in_progress: row.progress,
      streak: row.streak,
      ...(period === "today" ? {} : { days_played: daysInPeriod ? Math.min(row.days, daysInPeriod) : row.days * 9 }),
      ...(daysInPeriod ? { days_in_period: daysInPeriod } : {}),
    }));
}

/** `?mock_board=empty|error` on the page address shows the board's empty and failed states. */
function mockBoard(url: URL): string | null {
  const fromPage = typeof location === "undefined" ? null : new URLSearchParams(location.search).get("mock_board");
  return url.searchParams.get("mock_board") ?? fromPage;
}

function boardGuild(url: URL): void {
  if (mockBoard(url) === "error") throw new MockError(500, "server_error", "The board could not be loaded.");
  const guild = url.searchParams.get("guild_id") ?? "";
  if (!guild) throw new MockError(400, "no_guild", "Leaderboards belong to a server.");
  if (guild === "forbidden") throw new MockError(403, "not_member", "Join this server to see its board.");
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
          available: true,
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
        streak: { daily: { current: mockStreak(player), best: Math.max(MOCK_STREAK, mockStreak(player)) } },
      };
      return HttpResponse.json(body);
    } catch (error) {
      return fail(error);
    }
  }),

  http.get("/api/scoreboard", ({ request }) => {
    try {
      const url = new URL(request.url);
      const player = requirePlayer(request);
      boardGuild(url);
      if (mockBoard(url) === "empty") return HttpResponse.json({ day: "today", date_pt: laParts().date, puzzle_number: 7, rows: [] });
      return HttpResponse.json({ day: "today", date_pt: laParts().date, puzzle_number: 7, rows: boardRows(player, "today") });
    } catch (error) {
      return fail(error);
    }
  }),

  http.get("/api/leaderboard", ({ request }) => {
    try {
      const url = new URL(request.url);
      const player = requirePlayer(request);
      boardGuild(url);
      const period = url.searchParams.get("period") ?? "week";
      if (!["today", "week", "month", "all"].includes(period)) throw new MockError(400, "invalid_guess", "Unknown period.");
      return HttpResponse.json({ period, date_pt: laParts().date, rows: mockBoard(url) === "empty" ? [] : boardRows(player, period) });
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
