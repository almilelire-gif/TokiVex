import "server-only";
import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import { cached } from "@/lib/catalog/cache";
import { createTranslator } from "./providers";
import { tmdbClient, type TmdbMediaInput } from "./tmdb";

const MAX_CHARS = 2500; // limita el gasto de cuota por sinopsis
const THIRTY_DAYS = 60 * 60 * 24 * 30;

const translator = createTranslator();
const tmdb = process.env.TMDB_API_KEY ? tmdbClient(process.env.TMDB_API_KEY) : null;

export type DescriptionSource = "anilist" | "tmdb" | "machine";

/** Doble caché: memoria (por instancia) + caché de datos de Next.js (persistente en Vercel). */
function persistent<T>(keyParts: string[], loader: () => Promise<T>): Promise<T> {
  return cached(keyParts.join(":"), THIRTY_DAYS * 1000, () =>
    unstable_cache(loader, ["tokivex", ...keyParts], { revalidate: THIRTY_DAYS, tags: ["sinopsis"] })(),
  );
}

async function machineTranslate(text: string): Promise<string | null> {
  const source = text.trim().slice(0, MAX_CHARS);
  if (!translator || !source) return null;
  const hash = createHash("sha1").update(source).digest("hex");
  return persistent(["tr", translator.id, hash], async () => (await translator.translate([source]))[0] ?? null);
}

/**
 * Sinopsis en español, por orden de preferencia:
 * 1. TMDB (escrita por personas, sin cuota mensual), si hay TMDB_API_KEY.
 * 2. Traducción automática (DeepL / Google), si hay clave.
 * 3. Texto original de AniList (inglés).
 */
export async function spanishDescription(
  media: TmdbMediaInput & { id: number; description: string },
): Promise<{ text: string; source: DescriptionSource }> {
  if (tmdb) {
    try {
      // "" = sin coincidencia (también se cachea para no repetir la búsqueda).
      const overview = await persistent(["tmdb", String(media.id)], async () => (await tmdb.spanishOverview(media)) ?? "");
      if (overview) return { text: overview, source: "tmdb" };
    } catch (err) {
      console.error("[TokiVex] TMDB no disponible:", err);
    }
  }
  try {
    const translated = await machineTranslate(media.description);
    if (translated) return { text: translated, source: "machine" };
  } catch (err) {
    console.error("[TokiVex] Traducción no disponible:", err);
  }
  return { text: media.description, source: "anilist" };
}
