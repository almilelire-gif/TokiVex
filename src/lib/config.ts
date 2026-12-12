/**
 * Configuración centralizada y tipada a partir de variables de entorno.
 * Las variables NEXT_PUBLIC_* se incrustan en el bundle del cliente:
 * nunca pongas secretos en ellas.
 */

export const siteConfig = {
  name: "TokiVex",
  shortName: "TokiVex",
  description:
    "TokiVex: descubre anime, sigue tus series, guarda tu lista y retoma cada episodio donde lo dejaste, en el móvil o en el ordenador.",
  locale: "es-ES",
  timeZone: "Europe/Madrid",
  url: process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "http://localhost:3000",
  themeColor: "#0b0d12",
} as const;

export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

/** Firebase se activa solo si están las claves mínimas. Si no, modo local. */
export function isFirebaseConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId && firebaseConfig.appId);
}

/** Solo servidor. */
export const serverConfig = {
  /** "anilist" (por defecto) o "fixtures" (datos de ejemplo sin red, para CI y desarrollo offline). */
  catalogSource: (process.env.TOKIVEX_CATALOG_SOURCE ?? "anilist") as "anilist" | "fixtures",
  /** Activa el proveedor de vídeo de demostración (contenido con licencia abierta). */
  // Sin valor explícito: activado en desarrollo (para que el reproductor funcione nada más
  // clonar) y desactivado en producción.
  demoStreams:
    process.env.TOKIVEX_DEMO_STREAMS === "true" ||
    (process.env.TOKIVEX_DEMO_STREAMS === undefined && process.env.NODE_ENV === "development"),
  /** URL opcional de un catálogo JSON de emisiones con licencia (ver README). */
  licensedCatalogUrl: process.env.TOKIVEX_LICENSED_CATALOG_URL || "",
};
