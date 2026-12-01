import type { GameId } from "./constants";

export const SEEN_LIMIT = 500;
const SEEN_KEY = "bibdle.seen.v1";
const HELP_KEY = "bibdle.help_seen.v1";
const TALLY_KEY = "bibdle.session.v1";

type SeenMap = Partial<Record<GameId, string[]>>;

function memoryStore(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => data.delete(key),
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

function readMap(storage: Storage): SeenMap {
  const raw = storage.getItem(SEEN_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as SeenMap;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function readSeen(game: GameId, storage: Storage = localStorage): string[] {
  const list = readMap(storage)[game];
  return Array.isArray(list) ? list.filter((id) => typeof id === "string").slice(-SEEN_LIMIT) : [];
}

/** Most recent id is last. Repeats move to the end. Capped at 500 per game. */
export function rememberSeen(game: GameId, id: string, storage: Storage = localStorage): string[] {
  const map = readMap(storage);
  const prev = (map[game] ?? []).filter((item) => item !== id);
  const next = [...prev, id].slice(-SEEN_LIMIT);
  map[game] = next;
  storage.setItem(SEEN_KEY, JSON.stringify(map));
  return next;
}

export function helpSeen(storage: Storage = localStorage): boolean {
  return storage.getItem(HELP_KEY) === "1";
}

export function markHelpSeen(storage: Storage = localStorage): void {
  storage.setItem(HELP_KEY, "1");
}

export interface SessionTally {
  played: number;
  solved: number;
}

export function readTally(storage: Storage = sessionStorage): SessionTally {
  const raw = storage.getItem(TALLY_KEY);
  if (!raw) return { played: 0, solved: 0 };
  try {
    const parsed = JSON.parse(raw) as SessionTally;
    return {
      played: Number(parsed.played) || 0,
      solved: Number(parsed.solved) || 0,
    };
  } catch {
    return { played: 0, solved: 0 };
  }
}

export function bumpTally(solved: boolean, storage: Storage = sessionStorage): SessionTally {
  const current = readTally(storage);
  const next = { played: current.played + 1, solved: current.solved + (solved ? 1 : 0) };
  storage.setItem(TALLY_KEY, JSON.stringify(next));
  return next;
}

export { memoryStore };
