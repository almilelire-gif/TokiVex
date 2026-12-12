import type { KeyValueStorage } from "./local-repository";
import {
  LOCAL_USER,
  normalizeReviewInput,
  sortReviews,
  summarize,
  type Review,
  type ReviewInput,
  type ReviewRepository,
  type ReviewSort,
} from "./types";

/**
 * Reseñas en modo local (sin cuenta): solo existen en este dispositivo y solo
 * las ve su autor. Al iniciar sesión se publican en Firestore.
 */
export class LocalReviewRepository implements ReviewRepository {
  readonly kind = "local" as const;
  readonly isPublic = false;
  private key = "tokivex:v1:reviews";

  constructor(private storage: KeyValueStorage) {}

  private read(): Record<string, Review> {
    try {
      const raw = this.storage.getItem(this.key);
      return raw ? (JSON.parse(raw) as Record<string, Review>) : {};
    } catch {
      return {};
    }
  }

  private write(all: Record<string, Review>) {
    this.storage.setItem(this.key, JSON.stringify(all));
  }

  all(): Review[] {
    return Object.values(this.read());
  }

  reset() {
    this.storage.removeItem(this.key);
  }

  async summary(animeId: number) {
    return summarize(this.all().filter((r) => r.animeId === animeId));
  }

  async list(animeId: number, sort: ReviewSort, limit = 20) {
    return sortReviews(this.all().filter((r) => r.animeId === animeId), sort).slice(0, limit);
  }

  async getMine(animeId: number) {
    return this.read()[String(animeId)] ?? null;
  }

  async save(input: ReviewInput) {
    const clean = normalizeReviewInput(input);
    const all = this.read();
    const prev = all[String(clean.animeId)];
    const now = Date.now();
    const review: Review = {
      ...clean,
      uid: LOCAL_USER.uid,
      authorName: "Tú",
      createdAt: prev?.createdAt ?? now,
      updatedAt: now,
    };
    all[String(clean.animeId)] = review;
    this.write(all);
    return review;
  }

  async remove(animeId: number) {
    const all = this.read();
    delete all[String(animeId)];
    this.write(all);
  }
}
