"use client";

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit as qLimit,
  orderBy,
  query,
  setDoc,
  where,
  writeBatch,
  type Firestore,
} from "firebase/firestore";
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

/**
 * Adaptador Cloud Firestore.
 *
 * Estructura (ver firestore.rules):
 *   users/{uid}                       → { displayName, preferences, createdAt, updatedAt }
 *   users/{uid}/watchlist/{animeId}   → WatchlistItem
 *   users/{uid}/progress/{animeId}_{ep} → ProgressEntry (un doc por episodio)
 *   users/{uid}/history/{animeId}     → ProgressEntry del último episodio visto (para "Continuar viendo")
 *
 * `history` está desnormalizado a propósito: "Continuar viendo" es una sola
 * consulta ordenada por updatedAt (índice simple automático) sin agrupar.
 */
export class FirestoreUserDataRepository implements UserDataRepository {
  readonly kind = "firestore" as const;

  constructor(private db: Firestore, private uid: string) {}

  private userDoc() {
    return doc(this.db, "users", this.uid);
  }
  private col(name: "watchlist" | "progress" | "history") {
    return collection(this.db, "users", this.uid, name);
  }

  async getPreferences() {
    const snap = await getDoc(this.userDoc());
    return { ...DEFAULT_PREFERENCES, ...(snap.data()?.preferences ?? {}) } as UserPreferences;
  }

  async savePreferences(prefs: Partial<UserPreferences>) {
    const merged = { ...(await this.getPreferences()), ...prefs };
    await setDoc(this.userDoc(), { preferences: merged, updatedAt: Date.now() }, { merge: true });
    return merged;
  }

  async listWatchlist() {
    const snap = await getDocs(query(this.col("watchlist"), orderBy("updatedAt", "desc")));
    return snap.docs.map((d) => d.data() as WatchlistItem);
  }

  async getWatchlistItem(animeId: number) {
    const snap = await getDoc(doc(this.col("watchlist"), String(animeId)));
    return snap.exists() ? (snap.data() as WatchlistItem) : null;
  }

  async upsertWatchlistItem(item: WatchlistInput) {
    const prev = await this.getWatchlistItem(item.animeId);
    const now = Date.now();
    const next: WatchlistItem = { ...item, addedAt: prev?.addedAt ?? now, updatedAt: now };
    await setDoc(doc(this.col("watchlist"), String(item.animeId)), next);
    return next;
  }

  async removeWatchlistItem(animeId: number) {
    await deleteDoc(doc(this.col("watchlist"), String(animeId)));
  }

  async saveProgress(entry: ProgressInput) {
    const next: ProgressEntry = {
      ...entry,
      position: Math.floor(entry.position),
      duration: Math.floor(entry.duration),
      completed: isCompleted(entry.position, entry.duration),
      updatedAt: Date.now(),
    };
    const batch = writeBatch(this.db);
    batch.set(doc(this.col("progress"), `${entry.animeId}_${entry.episode}`), next);
    batch.set(doc(this.col("history"), String(entry.animeId)), next);
    await batch.commit();
    return next;
  }

  async getProgress(animeId: number, episode: number) {
    const snap = await getDoc(doc(this.col("progress"), `${animeId}_${episode}`));
    return snap.exists() ? (snap.data() as ProgressEntry) : null;
  }

  async listAnimeProgress(animeId: number) {
    const snap = await getDocs(query(this.col("progress"), where("animeId", "==", animeId)));
    return snap.docs.map((d) => d.data() as ProgressEntry).sort((a, b) => a.episode - b.episode);
  }

  async listContinueWatching(limit = 20) {
    const snap = await getDocs(query(this.col("history"), orderBy("updatedAt", "desc"), qLimit(limit)));
    return snap.docs.map((d) => d.data() as ProgressEntry);
  }

  async clearHistory() {
    for (const name of ["progress", "history"] as const) {
      const snap = await getDocs(this.col(name));
      // Lotes de 400 (límite de Firestore: 500 operaciones por lote).
      for (let i = 0; i < snap.docs.length; i += 400) {
        const batch = writeBatch(this.db);
        snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
    }
  }

  /** Copia los datos del perfil local a la cuenta (al iniciar sesión por primera vez). */
  async importLocal(data: { watchlist: WatchlistItem[]; progress: ProgressEntry[] }) {
    const ops: Array<(b: ReturnType<typeof writeBatch>) => void> = [];
    for (const w of data.watchlist) ops.push((b) => b.set(doc(this.col("watchlist"), String(w.animeId)), w, { merge: true }));
    const latest = new Map<number, ProgressEntry>();
    for (const p of data.progress) {
      ops.push((b) => b.set(doc(this.col("progress"), `${p.animeId}_${p.episode}`), p, { merge: true }));
      const cur = latest.get(p.animeId);
      if (!cur || p.updatedAt > cur.updatedAt) latest.set(p.animeId, p);
    }
    for (const p of latest.values()) ops.push((b) => b.set(doc(this.col("history"), String(p.animeId)), p, { merge: true }));
    for (let i = 0; i < ops.length; i += 400) {
      const batch = writeBatch(this.db);
      ops.slice(i, i + 400).forEach((op) => op(batch));
      await batch.commit();
    }
  }
}
