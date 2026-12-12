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

// ── Reseñas y valoraciones (estilo Crunchyroll: 1–5 estrellas + reseña opcional) ──

export type Stars = 1 | 2 | 3 | 4 | 5;

export interface Review {
  animeId: number;
  /** Autor; el id del documento es el uid, así hay una sola reseña por usuario y serie. */
  uid: string;
  authorName: string;
  rating: Stars;
  /** Título y texto opcionales: se puede valorar sin escribir reseña. */
  title: string;
  body: string;
  spoiler: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface ReviewSummary {
  count: number;
  /** Media de 1 a 5 (0 si no hay valoraciones). */
  average: number;
  /** Número de valoraciones de 1, 2, 3, 4 y 5 estrellas (índices 0–4). */
  distribution: [number, number, number, number, number];
}

export type ReviewSort = "recent" | "best" | "worst";

export interface ReviewInput {
  animeId: number;
  rating: Stars;
  title: string;
  body: string;
  spoiler: boolean;
}

export const REVIEW_LIMITS = { title: 100, body: 3000, authorName: 60 } as const;

export interface ReviewRepository {
  readonly kind: "local" | "firestore";
  /** false = solo se guarda en este dispositivo (perfil local, sin cuenta). */
  readonly isPublic: boolean;
  summary(animeId: number): Promise<ReviewSummary>;
  list(animeId: number, sort: ReviewSort, limit?: number): Promise<Review[]>;
  getMine(animeId: number): Promise<Review | null>;
  save(input: ReviewInput): Promise<Review>;
  remove(animeId: number): Promise<void>;
}

export function isStars(n: unknown): n is Stars {
  return n === 1 || n === 2 || n === 3 || n === 4 || n === 5;
}

/** Recorta y valida una reseña antes de guardarla (mismas reglas que firestore.rules). */
export function normalizeReviewInput(input: ReviewInput): ReviewInput {
  if (!Number.isInteger(input.animeId) || input.animeId <= 0) throw new Error("Serie no válida.");
  if (!isStars(input.rating)) throw new Error("Elige de 1 a 5 estrellas.");
  const title = input.title.trim().slice(0, REVIEW_LIMITS.title);
  const body = input.body.trim().slice(0, REVIEW_LIMITS.body);
  if (title && !body) throw new Error("Escribe el texto de la reseña o borra el título.");
  return { animeId: input.animeId, rating: input.rating, title, body, spoiler: Boolean(input.spoiler) && Boolean(body) };
}

export function summarize(reviews: Pick<Review, "rating">[]): ReviewSummary {
  const distribution: ReviewSummary["distribution"] = [0, 0, 0, 0, 0];
  let sum = 0;
  for (const r of reviews) {
    distribution[r.rating - 1] = (distribution[r.rating - 1] ?? 0) + 1;
    sum += r.rating;
  }
  return { count: reviews.length, average: reviews.length ? sum / reviews.length : 0, distribution };
}

export function sortReviews<T extends Pick<Review, "rating" | "updatedAt">>(list: T[], sort: ReviewSort): T[] {
  const copy = [...list];
  if (sort === "best") copy.sort((a, b) => b.rating - a.rating || b.updatedAt - a.updatedAt);
  else if (sort === "worst") copy.sort((a, b) => a.rating - b.rating || b.updatedAt - a.updatedAt);
  else copy.sort((a, b) => b.updatedAt - a.updatedAt);
  return copy;
}
