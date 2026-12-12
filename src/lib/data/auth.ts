"use client";

import { isFirebaseConfigured } from "@/lib/config";
import { getFirebase } from "./firebase-client";
import { LOCAL_USER, type AuthService } from "./types";

class NotAvailableError extends Error {
  constructor() {
    super("Las cuentas no están activadas en esta instalación de TokiVex.");
  }
}

/** Sin Firebase: siempre hay un "perfil local" y no existen cuentas. */
export const localAuthService: AuthService = {
  kind: "local",
  supportsAccounts: false,
  onChange(cb) {
    cb(LOCAL_USER);
    return () => {};
  },
  async signInWithEmail() {
    throw new NotAvailableError();
  },
  async signUpWithEmail() {
    throw new NotAvailableError();
  },
  async signInWithGoogle() {
    throw new NotAvailableError();
  },
  async sendPasswordReset() {
    throw new NotAvailableError();
  },
  async signOut() {},
};

/** Firebase Authentication (correo/contraseña y Google). */
export const firebaseAuthService: AuthService = {
  kind: "firebase",
  supportsAccounts: true,
  onChange(cb) {
    let unsub = () => {};
    let cancelled = false;
    void (async () => {
      const [{ auth }, { onAuthStateChanged }] = await Promise.all([getFirebase(), import("firebase/auth")]);
      if (cancelled) return;
      unsub = onAuthStateChanged(auth, (u) => {
        cb(
          u
            ? {
                uid: u.uid,
                displayName: u.displayName || u.email?.split("@")[0] || "Usuario",
                email: u.email,
                photoURL: u.photoURL,
                isLocal: false,
              }
            : null,
        );
      });
    })();
    return () => {
      cancelled = true;
      unsub();
    };
  },
  async signInWithEmail(email, password) {
    const [{ auth }, { signInWithEmailAndPassword }] = await Promise.all([getFirebase(), import("firebase/auth")]);
    await signInWithEmailAndPassword(auth, email, password);
  },
  async signUpWithEmail(name, email, password) {
    const [{ auth, db }, { createUserWithEmailAndPassword, updateProfile }, { doc, setDoc }] = await Promise.all([
      getFirebase(),
      import("firebase/auth"),
      import("firebase/firestore"),
    ]);
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    const now = Date.now();
    await setDoc(doc(db, "users", cred.user.uid), { displayName: name, createdAt: now, updatedAt: now }, { merge: true });
  },
  async signInWithGoogle() {
    const [{ auth }, { GoogleAuthProvider, signInWithPopup, signInWithRedirect }] = await Promise.all([
      getFirebase(),
      import("firebase/auth"),
    ]);
    const provider = new GoogleAuthProvider();
    // En PWA instalada (iOS) las ventanas emergentes fallan: se usa redirección.
    const standalone = window.matchMedia("(display-mode: standalone)").matches;
    if (standalone) await signInWithRedirect(auth, provider);
    else await signInWithPopup(auth, provider);
  },
  async sendPasswordReset(email) {
    const [{ auth }, { sendPasswordResetEmail }] = await Promise.all([getFirebase(), import("firebase/auth")]);
    await sendPasswordResetEmail(auth, email);
  },
  async signOut() {
    const [{ auth }, { signOut }] = await Promise.all([getFirebase(), import("firebase/auth")]);
    await signOut(auth);
  },
};

export function createAuthService(): AuthService {
  return isFirebaseConfigured() ? firebaseAuthService : localAuthService;
}

/** Mensajes de error de Firebase Auth en español. */
export function authErrorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code ?? "";
  const map: Record<string, string> = {
    "auth/invalid-email": "El correo electrónico no es válido.",
    "auth/invalid-credential": "Correo o contraseña incorrectos.",
    "auth/wrong-password": "Correo o contraseña incorrectos.",
    "auth/user-not-found": "No hay ninguna cuenta con ese correo.",
    "auth/email-already-in-use": "Ya existe una cuenta con ese correo.",
    "auth/weak-password": "La contraseña debe tener al menos 6 caracteres.",
    "auth/too-many-requests": "Demasiados intentos. Espera unos minutos y vuelve a probar.",
    "auth/popup-closed-by-user": "Se cerró la ventana de inicio de sesión.",
    "auth/network-request-failed": "Sin conexión. Revisa tu red e inténtalo de nuevo.",
  };
  return map[code] ?? (err instanceof Error ? err.message : "Ha ocurrido un error inesperado.");
}
