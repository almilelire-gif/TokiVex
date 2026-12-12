/**
 * Dominio de datos de usuario y contratos de persistencia.
 * La interfaz de usuario SOLO conoce estas interfaces; los adaptadores
 * (localStorage, Firestore, o cualquier otro) son intercambiables.
 */

export type WatchStatus = "planned" | "watching" | "completed" | "dropped";

export interface MediaRef {
  animeId: number;
  title: string;
  cover: string;
}

export interface WatchlistItem extends MediaRef {
  status: WatchStatus;
  addedAt: number;
  updatedAt: number;
}

export interface ProgressEntry extends MediaRef {
  episode: number;
  /** Segundos reproducidos. */
  position: number;
  /** Duración total en segundos. */
  duration: number;
  completed: boolean;
  updatedAt: number;
}

export interface UserPreferences {
  subtitleLanguage: "es-ES" | "es-419" | "en" | "off";
  audioLanguage: "ja" | "es-ES" | "es-419" | "en";
  autoplayNext: boolean;
  autoSkipIntro: boolean;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  subtitleLanguage: "es-ES",
  audioLanguage: "ja",
  autoplayNext: true,
  autoSkipIntro: false,
};

export type ProgressInput = Omit<ProgressEntry, "updatedAt" | "completed">;
export type WatchlistInput = Omit<WatchlistItem, "addedAt" | "updatedAt">;

/** Repositorio de datos de UN usuario (ya ligado a su uid). */
export interface UserDataRepository {
  readonly kind: "local" | "firestore";
  getPreferences(): Promise<UserPreferences>;
  savePreferences(prefs: Partial<UserPreferences>): Promise<UserPreferences>;

  listWatchlist(): Promise<WatchlistItem[]>;
  getWatchlistItem(animeId: number): Promise<WatchlistItem | null>;
  upsertWatchlistItem(item: WatchlistInput): Promise<WatchlistItem>;
  removeWatchlistItem(animeId: number): Promise<void>;

  saveProgress(entry: ProgressInput): Promise<ProgressEntry>;
  getProgress(animeId: number, episode: number): Promise<ProgressEntry | null>;
  listAnimeProgress(animeId: number): Promise<ProgressEntry[]>;
  /** Último episodio visto de cada serie, más reciente primero. */
  listContinueWatching(limit?: number): Promise<ProgressEntry[]>;
  clearHistory(): Promise<void>;
}

export interface AppUser {
  uid: string;
  displayName: string;
  email: string | null;
  photoURL: string | null;
  /** true = perfil local del dispositivo (sin cuenta). */
  isLocal: boolean;
}

export interface AuthService {
  readonly kind: "local" | "firebase";
  readonly supportsAccounts: boolean;
  onChange(cb: (user: AppUser | null) => void): () => void;
  signInWithEmail(email: string, password: string): Promise<void>;
  signUpWithEmail(name: string, email: string, password: string): Promise<void>;
  signInWithGoogle(): Promise<void>;
  sendPasswordReset(email: string): Promise<void>;
  signOut(): Promise<void>;
}

/**
 * Un episodio cuenta como visto al superar el 90 % o, en vídeos de más de
 * 10 minutos, cuando solo quedan los créditos (menos de 90 s).
 */
export function isCompleted(position: number, duration: number): boolean {
  if (!duration || duration <= 0) return false;
  return position / duration >= 0.9 || (duration >= 600 && duration - position <= 90);
}

export const LOCAL_USER: AppUser = {
  uid: "local",
  displayName: "Perfil local",
  email: null,
  photoURL: null,
  isLocal: true,
};
