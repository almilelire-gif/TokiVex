import {
  DEFAULT_PREFERENCES,
  isCompleted,
  type ProgressEntry,
  type ProgressInput,
  type UserDataRepository,
  type UserPreferences,
  type WatchlistInput,
  type WatchlistItem,
} from "./types";

/** Almacenamiento clave-valor mínimo (localStorage o un Map en tests). */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

interface LocalState {
  version: 1;
  preferences: UserPreferences;
  watchlist: Record<string, WatchlistItem>;
  progress: Record<string, ProgressEntry>;
}

const MAX_PROGRESS = 500;

/**
 * Adaptador local: guarda todo en el dispositivo. Se usa sin Firebase o
 * mientras el usuario no ha iniciado sesión (modo invitado).
 */
export class LocalUserDataRepository implements UserDataRepository {
  readonly kind = "local" as const;
  private key: string;

  constructor(private storage: KeyValueStorage, uid = "local") {
    this.key = `tokivex:v1:${uid}`;
  }

  private read(): LocalState {
    try {
      const raw = this.storage.getItem(this.key);
      if (raw) {
        const parsed = JSON.parse(raw) as LocalState;
        if (parsed.version === 1) {
          return { ...parsed, preferences: { ...DEFAULT_PREFERENCES, ...parsed.preferences } };
        }
      }
    } catch {
      /* datos corruptos: se reinicia */
    }
    return { version: 1, preferences: { ...DEFAULT_PREFERENCES }, watchlist: {}, progress: {} };
  }

  private write(state: LocalState) {
    // Poda: conserva las entradas de progreso más recientes.
    const entries = Object.entries(state.progress);
    if (entries.length > MAX_PROGRESS) {
      entries.sort((a, b) => b[1].updatedAt - a[1].updatedAt);
      state.progress = Object.fromEntries(entries.slice(0, MAX_PROGRESS));
    }
    this.storage.setItem(this.key, JSON.stringify(state));
  }

  async getPreferences() {
    return this.read().preferences;
  }

  async savePreferences(prefs: Partial<UserPreferences>) {
    const s = this.read();
    s.preferences = { ...s.preferences, ...prefs };
    this.write(s);
    return s.preferences;
  }

  async listWatchlist() {
    return Object.values(this.read().watchlist).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async getWatchlistItem(animeId: number) {
    return this.read().watchlist[animeId] ?? null;
  }

  async upsertWatchlistItem(item: WatchlistInput) {
    const s = this.read();
    const now = Date.now();
    const prev = s.watchlist[item.animeId];
    const next: WatchlistItem = { ...item, addedAt: prev?.addedAt ?? now, updatedAt: now };
    s.watchlist[item.animeId] = next;
    this.write(s);
    return next;
  }

  async removeWatchlistItem(animeId: number) {
    const s = this.read();
    delete s.watchlist[animeId];
    this.write(s);
  }

  async saveProgress(entry: ProgressInput) {
    const s = this.read();
    const next: ProgressEntry = {
      ...entry,
      completed: isCompleted(entry.position, entry.duration),
      updatedAt: Date.now(),
    };
    s.progress[`${entry.animeId}_${entry.episode}`] = next;
    this.write(s);
    return next;
  }

  async getProgress(animeId: number, episode: number) {
    return this.read().progress[`${animeId}_${episode}`] ?? null;
  }

  async listAnimeProgress(animeId: number) {
    return Object.values(this.read().progress)
      .filter((p) => p.animeId === animeId)
      .sort((a, b) => a.episode - b.episode);
  }

  async listContinueWatching(limit = 20) {
    const latest = new Map<number, ProgressEntry>();
    for (const p of Object.values(this.read().progress)) {
      const cur = latest.get(p.animeId);
      if (!cur || p.updatedAt > cur.updatedAt) latest.set(p.animeId, p);
    }
    return [...latest.values()].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, limit);
  }

  async clearHistory() {
    const s = this.read();
    s.progress = {};
    this.write(s);
  }

  /** Exporta todo (para migrarlo a la cuenta al iniciar sesión). */
  snapshot(): LocalState {
    return this.read();
  }

  reset() {
    this.storage.removeItem(this.key);
  }
}

/** Almacenamiento en memoria (SSR, tests o navegadores sin localStorage). */
export class MemoryStorage implements KeyValueStorage {
  private map = new Map<string, string>();
  getItem(k: string) {
    return this.map.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.map.set(k, v);
  }
  removeItem(k: string) {
    this.map.delete(k);
  }
}
