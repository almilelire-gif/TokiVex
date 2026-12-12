"use client";

import { firebaseConfig, isFirebaseConfigured } from "@/lib/config";
import type { FirebaseApp } from "firebase/app";
import type { Auth } from "firebase/auth";
import type { Firestore } from "firebase/firestore";

/**
 * Inicialización perezosa de Firebase: los módulos solo se descargan si
 * Firebase está configurado, para que el modo local no cargue ~100 kB extra.
 */
let instance: Promise<{ app: FirebaseApp; auth: Auth; db: Firestore }> | null = null;

export function getFirebase() {
  if (!isFirebaseConfigured()) throw new Error("Firebase no está configurado");
  instance ??= (async () => {
    const [{ initializeApp, getApps, getApp }, authMod, fsMod] = await Promise.all([
      import("firebase/app"),
      import("firebase/auth"),
      import("firebase/firestore"),
    ]);
    const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    const auth = authMod.getAuth(app);
    auth.languageCode = "es";
    let db: Firestore;
    try {
      // Caché persistente en IndexedDB: la lista y el historial funcionan sin conexión (PWA).
      db = fsMod.initializeFirestore(app, {
        localCache: fsMod.persistentLocalCache({ tabManager: fsMod.persistentMultipleTabManager() }),
      });
    } catch {
      db = fsMod.getFirestore(app);
    }
    if (process.env.NEXT_PUBLIC_FIREBASE_USE_EMULATORS === "true") {
      authMod.connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
      fsMod.connectFirestoreEmulator(db, "127.0.0.1", 8080);
    }
    return { app, auth, db };
  })();
  return instance;
}
