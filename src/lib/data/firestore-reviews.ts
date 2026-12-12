"use client";

import {
  average,
  collection,
  count,
  deleteDoc,
  doc,
  getAggregateFromServer,
  getCountFromServer,
  getDoc,
  getDocs,
  limit as qLimit,
  orderBy,
  query,
  setDoc,
  where,
  type Firestore,
} from "firebase/firestore";
import {
  normalizeReviewInput,
  REVIEW_LIMITS,
  type Review,
  type ReviewInput,
  type ReviewRepository,
  type ReviewSort,
  type ReviewSummary,
} from "./types";

/**
 * Reseñas públicas en Cloud Firestore.
 *
 *   reviews/{animeId}/items/{uid} → Review (una por usuario y serie)
 *
 * Lectura pública; cada usuario solo crea/edita/borra la suya (firestore.rules).
 * El resumen usa consultas de agregación (count/average): cuestan 1 lectura por
 * cada 1000 documentos, en lugar de leer todas las reseñas.
 */
export class FirestoreReviewRepository implements ReviewRepository {
  readonly kind = "firestore" as const;
  readonly isPublic = true;

  constructor(private db: Firestore, private uid: string, private authorName: string) {}

  private items(animeId: number) {
    return collection(this.db, "reviews", String(animeId), "items");
  }

  async summary(animeId: number): Promise<ReviewSummary> {
    const col = this.items(animeId);
    const [agg, ...stars] = await Promise.all([
      getAggregateFromServer(col, { n: count(), avg: average("rating") }),
      ...[1, 2, 3, 4, 5].map((n) => getCountFromServer(query(col, where("rating", "==", n)))),
    ]);
    const { n, avg } = agg.data();
    return {
      count: n,
      average: avg ?? 0,
      distribution: stars.map((s) => s.data().count) as ReviewSummary["distribution"],
    };
  }

  async list(animeId: number, sort: ReviewSort, limit = 20) {
    const order =
      sort === "best" ? orderBy("rating", "desc") : sort === "worst" ? orderBy("rating", "asc") : orderBy("updatedAt", "desc");
    const snap = await getDocs(query(this.items(animeId), order, qLimit(limit)));
    return snap.docs.map((d) => d.data() as Review);
  }

  async getMine(animeId: number) {
    const snap = await getDoc(doc(this.items(animeId), this.uid));
    return snap.exists() ? (snap.data() as Review) : null;
  }

  async save(input: ReviewInput) {
    const clean = normalizeReviewInput(input);
    const prev = await this.getMine(clean.animeId);
    const now = Date.now();
    const review: Review = {
      ...clean,
      uid: this.uid,
      authorName: (this.authorName.trim() || "Usuario").slice(0, REVIEW_LIMITS.authorName),
      createdAt: prev?.createdAt ?? now,
      updatedAt: now,
    };
    await setDoc(doc(this.items(clean.animeId), this.uid), review);
    return review;
  }

  async remove(animeId: number) {
    await deleteDoc(doc(this.items(animeId), this.uid));
  }
}
