"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createAuthService } from "@/lib/data/auth";
import { LocalUserDataRepository, MemoryStorage } from "@/lib/data/local-repository";
import { LOCAL_USER, type AppUser, type AuthService, type UserDataRepository } from "@/lib/data/types";

interface UserDataContextValue {
  /** Usuario actual. Sin sesión se usa el perfil local del dispositivo. */
  user: AppUser;
  /** false hasta conocer el estado de sesión (evita parpadeos). */
  ready: boolean;
  auth: AuthService;
  repo: UserDataRepository;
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
  const localRepo = useMemo(() => new LocalUserDataRepository(browserStorage()), []);
  const [user, setUser] = useState<AppUser>(LOCAL_USER);
  const [repo, setRepo] = useState<UserDataRepository>(localRepo);
  const [ready, setReady] = useState(false);
  const [revision, setRevision] = useState(0);
  const notifyChange = useCallback(() => setRevision((r) => r + 1), []);

  useEffect(() => {
    return auth.onChange(async (u) => {
      if (!u || u.isLocal) {
        setUser(LOCAL_USER);
        setRepo(localRepo);
        setReady(true);
        setRevision((r) => r + 1);
        return;
      }
      const [{ getFirebase }, { FirestoreUserDataRepository }] = await Promise.all([
        import("@/lib/data/firebase-client"),
        import("@/lib/data/firestore-repository"),
      ]);
      const { db } = await getFirebase();
      const remote = new FirestoreUserDataRepository(db, u.uid);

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
      setUser(u);
      setRepo(remote);
      setReady(true);
      setRevision((r) => r + 1);
    });
  }, [auth, localRepo]);

  const value = useMemo(
    () => ({ user, ready, auth, repo, revision, notifyChange }),
    [user, ready, auth, repo, revision, notifyChange],
  );
  return <UserDataContext.Provider value={value}>{children}</UserDataContext.Provider>;
}

export function useUserData() {
  const ctx = useContext(UserDataContext);
  if (!ctx) throw new Error("useUserData debe usarse dentro de <UserDataProvider>");
  return ctx;
}
