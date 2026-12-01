import type {
  AuthResponse,
  BookEntry,
  CharacterEntry,
  DayResponse,
  GameState,
  GuessEntry,
  GuessLists,
  Prompt,
} from "./types";
import type { GameId } from "../game/constants";
import type { EntryFeedback } from "./types";

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

interface GuessBody {
  index?: number;
  guess_id?: string;
  answer?: string;
}

export class BibdleApi {
  token?: string;
  guildId?: string;
  channelId?: string;

  setSession(session: { token: string; guildId?: string | null; channelId?: string | null }) {
    this.token = session.token;
    this.guildId = session.guildId || undefined;
    this.channelId = session.channelId || undefined;
  }

  exchange(code: string): Promise<AuthResponse> {
    return this.request<AuthResponse>("/api/auth/discord", {
      method: "POST",
      body: JSON.stringify({ code }),
      auth: false,
    });
  }

  day(): Promise<DayResponse> {
    return this.request<DayResponse>(this.withContext("/api/day"));
  }

  helpSeen(): Promise<{ help_seen_at: string }> {
    return this.request("/api/help-seen", { method: "POST", body: "{}" });
  }

  game(game: GameId): Promise<GameState> {
    return this.request<GameState>(this.withContext(`/api/game/${game}`)).then((state) => normalizeGame(game, state));
  }

  guess(game: GameId, body: GuessBody): Promise<GameState> {
    return this.request<GameState>(`/api/game/${game}/guess`, {
      method: "POST",
      body: JSON.stringify({ ...body, guild_id: this.guildId, channel_id: this.channelId }),
    }).then((state) => normalizeGame(game, state));
  }

  async lists(): Promise<GuessLists> {
    const manifest = await this.request<{ characters: { url: string }; books: { url: string } }>("/api/guess-list", { auth: false });
    const [characters, books] = await Promise.all([
      this.request<CharacterEntry[]>(manifest.characters.url, { auth: false }),
      this.request<BookEntry[]>(manifest.books.url, { auth: false }),
    ]);
    return { characters, books };
  }

  practiceNext(game: GameId, seenIds: string[]): Promise<{ practice_id: string; prompt: Prompt; max_guesses: number }> {
    return this.request(`/api/practice/${game}/next`, {
      method: "POST",
      auth: false,
      body: JSON.stringify({ seen_ids: seenIds.slice(0, 500) }),
    });
  }

  practiceGuess(
    game: GameId,
    body: { practice_id: string; entries: { index: number; guess_id?: string; answer?: string }[]; guess: GuessBody },
  ): Promise<Partial<GameState> & { status: GameState["status"]; entries: GuessEntry[] }> {
    return this.request(`/api/practice/${game}/guess`, {
      method: "POST",
      auth: false,
      body: JSON.stringify(body),
    });
  }

  async share(target: GameId | "day", image: Blob): Promise<{ message_id: string }> {
    const form = new FormData();
    form.set("guild_id", this.guildId ?? "");
    form.set("channel_id", this.channelId ?? "");
    form.set("game", target);
    form.set("image", image, "bibdle.png");
    return this.request("/api/share", { method: "POST", body: form });
  }

  private withContext(path: string): string {
    const url = new URL(path, "http://bibdle.local");
    if (this.guildId) url.searchParams.set("guild_id", this.guildId);
    if (this.channelId) url.searchParams.set("channel_id", this.channelId);
    return `${url.pathname}${url.search}`;
  }

  private async request<T>(path: string, init: RequestInit & { auth?: boolean } = {}): Promise<T> {
    const headers = new Headers(init.headers);
    const isForm = typeof FormData !== "undefined" && init.body instanceof FormData;
    if (!isForm && init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
    if (init.auth !== false && this.token) headers.set("Authorization", `Bearer ${this.token}`);
    const response = await fetch(path, { ...init, headers });
    const text = await response.text();
    const data = text ? (JSON.parse(text) as T & { error?: { code?: string; message?: string } }) : ({} as T);
    if (!response.ok) {
      const error = (data as { error?: { code?: string; message?: string } }).error;
      throw new ApiError(response.status, error?.code ?? "not_found", error?.message ?? "The request failed.");
    }
    return data;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function normalizeFeedback(game: GameId, raw: unknown): EntryFeedback {
  if (isRecord(raw) && typeof raw.type === "string") return raw as unknown as EntryFeedback;
  if (game === "classic" && isRecord(raw) && isRecord(raw.testament)) {
    return { type: "classic", traits: raw as unknown as Extract<EntryFeedback, { type: "classic" }>["traits"] };
  }
  if (game === "verse" && isRecord(raw) && typeof raw.color === "string") {
    return { type: "verse", tile: raw as unknown as Extract<EntryFeedback, { type: "verse" }>["tile"] };
  }
  if (isRecord(raw) && typeof raw.correct === "boolean" && typeof raw.source === "string") {
    return { type: "round", correct: raw.correct, source: raw.source };
  }
  if (isRecord(raw) && typeof raw.correct === "boolean") return { type: "mark", correct: raw.correct };
  return { type: "mark", correct: false };
}

export function normalizeGame(game: GameId, state: GameState): GameState {
  return {
    ...state,
    game,
    entries: state.entries.map((entry, index) => ({
      ...entry,
      index: entry.index ?? index,
      feedback: normalizeFeedback(game, entry.feedback),
    })),
  };
}
