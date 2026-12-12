"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createAuthService } from "@/lib/data/auth";
import { LocalUserDataRepository, MemoryStorage } from "@/lib/data/local-repository";
import { LocalReviewRepository } from "@/lib/data/local-reviews";
import { LOCAL_USER, type AppUser, type AuthService, type ReviewRepository, type UserDataRepository } from "@/lib/data/types";
import { LocalWatchLinkRepository, type WatchLinkRepository } from "@/lib/watch-links/repository";

interface UserDataContextValue {
  /** Usuario actual. Sin sesión se usa el perfil local del dispositivo. */
  user: AppUser;
  /** false hasta conocer el estado de sesión (evita parpadeos). */
  ready: boolean;
  auth: AuthService;
  repo: UserDataRepository;
  /** Reseñas: públicas con cuenta, solo en el dispositivo con perfil local. */
  reviews: ReviewRepository;
  /** Enlaces oficiales ("Dónde verlo") guardados por el usuario. */
  watchLinks: WatchLinkRepository;
  /** Se incrementa tras cada cambio: úsalo como dependencia para recargar datos. */
  revision: number;
  notifyChange: () => void;
}

const UserDataContext = createContext<UserDataContextValue | null>(null);

function browserStorage() {
  try {
    if (typeof window !== "undefined" && window.localStorage) return window.localStorage;
  } catch {
    /* modo privado de Safari, etc. */
  }
  return new MemoryStorage();
}

export function UserDataProvider({ children }: { children: React.ReactNode }) {
  const auth = useMemo(() => createAuthService(), []);
  const storage = useMemo(() => browserStorage(), []);
  const localRepo = useMemo(() => new LocalUserDataRepository(storage), [storage]);
  const localReviews = useMemo(() => new LocalReviewRepository(storage), [storage]);
  const [user, setUser] = useState<AppUser>(LOCAL_USER);
  const [repo, setRepo] = useState<UserDataRepository>(localRepo);
  const [reviews, setReviews] = useState<ReviewRepository>(localReviews);
  const localWatchLinks = useMemo(() => new LocalWatchLinkRepository(storage), [storage]);
  const [watchLinks, setWatchLinks] = useState<WatchLinkRepository>(localWatchLinks);
  const [ready, setReady] = useState(false);
  const [revision, setRevision] = useState(0);
  const notifyChange = useCallback(() => setRevision((r) => r + 1), []);

  useEffect(() => {
    const switchToLocal = () => {
      setUser(LOCAL_USER);
      setRepo(localRepo);
      setReviews(localReviews);
      setWatchLinks(localWatchLinks);
      setReady(true);
      setRevision((r) => r + 1);
    };
    return auth.onChange(async (u) => {
      if (!u || u.isLocal) return switchToLocal();
      try {
        await connectRemote(u);
      } catch (err) {
        // Sin esto `ready` no llegaría a true y el reproductor (y el resto) se quedaría esperando.
        console.error("[TokiVex] Firebase no disponible; se usa el perfil local:", err);
        switchToLocal();
      }
    });

    async function connectRemote(u: AppUser) {
      const [{ getFirebase }, { FirestoreUserDataRepository }, { FirestoreReviewRepository }, { FirestoreWatchLinkRepository }] = await Promise.all([
        import("@/lib/data/firebase-client"),
        import("@/lib/data/firestore-repository"),
        import("@/lib/data/firestore-reviews"),
        import("@/lib/watch-links/firestore"),
      ]);
      const { db } = await getFirebase();
      const remote = new FirestoreUserDataRepository(db, u.uid);
      const remoteReviews = new FirestoreReviewRepository(db, u.uid, u.displayName);
      const remoteWatchLinks = new FirestoreWatchLinkRepository(db, u.uid);

      // Primer inicio de sesión en este dispositivo: se suben los datos del perfil local.
      const snap = localRepo.snapshot();
      const watchlist = Object.values(snap.watchlist);
      const progress = Object.values(snap.progress);
      if (watchlist.length || progress.length) {
        try {
          await remote.importLocal({ watchlist, progress });
          localRepo.reset();
        } catch (err) {
          console.error("[TokiVex] No se pudieron migrar los datos locales:", err);
        }
      }
      // Las valoraciones hechas sin cuenta se publican al iniciar sesión.
      const pending = localReviews.all();
      if (pending.length) {
        try {
          for (const r of pending) await remoteReviews.save(r);
          localReviews.reset();
        } catch (err) {
          console.error("[TokiVex] No se pudieron publicar las reseñas locales:", err);
        }
      }
      // Los enlaces "Dónde verlo" guardados sin cuenta pasan a la cuenta.
      const pendingLinks = localWatchLinks.all();
      if (pendingLinks.length) {
        try {
          await remoteWatchLinks.importLocal(pendingLinks);
          localWatchLinks.reset();
        } catch (err) {
          console.error("[TokiVex] No se pudieron migrar los enlaces guardados:", err);
        }
      }
      setUser(u);
      setRepo(remote);
      setReviews(remoteReviews);
      setWatchLinks(remoteWatchLinks);
      setReady(true);
      setRevision((r) => r + 1);
    }
  }, [auth, localRepo, localReviews, localWatchLinks]);

  const value = useMemo(
    () => ({ user, ready, auth, repo, reviews, watchLinks, revision, notifyChange }),
    [user, ready, auth, repo, reviews, watchLinks, revision, notifyChange],
  );
  return <UserDataContext.Provider value={value}>{children}</UserDataContext.Provider>;
}

export function useUserData() {
  const ctx = useContext(UserDataContext);
  if (!ctx) throw new Error("useUserData debe usarse dentro de <UserDataProvider>");
  return ctx;
}
