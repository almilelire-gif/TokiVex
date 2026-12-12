"use client";

import { collection, deleteDoc, doc, getDocs, query, setDoc, where, type Firestore } from "firebase/firestore";
import { normalizeWatchLink, sortLinks, type SavedWatchLink, type WatchLinkRepository } from "./repository";
import type { OfficialServiceId } from "./services";

/**
 * Enlaces oficiales guardados en Cloud Firestore (privados del usuario).
 *
 *   users/{uid}/watchLinks/{animeId}_{serviceId} → SavedWatchLink
 *
 * firestore.rules valida el servicio y que la URL sea https de su dominio oficial.
 */
export class FirestoreWatchLinkRepository implements WatchLinkRepository {
  readonly kind = "firestore" as const;

  constructor(private db: Firestore, private uid: string) {}

  private col() {
    return collection(this.db, "users", this.uid, "watchLinks");
  }

  async list(animeId: number) {
    const snap = await getDocs(query(this.col(), where("animeId", "==", animeId)));
    return sortLinks(snap.docs.map((d) => d.data() as SavedWatchLink));
  }

  async save(animeId: number, rawUrl: string) {
    const { serviceId, url } = normalizeWatchLink(animeId, rawUrl);
    const link: SavedWatchLink = { animeId, serviceId, url, addedAt: Date.now() };
    await setDoc(doc(this.col(), `${animeId}_${serviceId}`), link);
    return link;
  }

  async remove(animeId: number, serviceId: OfficialServiceId) {
    await deleteDoc(doc(this.col(), `${animeId}_${serviceId}`));
  }

  /** Sube los enlaces guardados sin cuenta en este dispositivo. */
  async importLocal(links: SavedWatchLink[]) {
    for (const l of links) await setDoc(doc(this.col(), `${l.animeId}_${l.serviceId}`), l);
  }
}
