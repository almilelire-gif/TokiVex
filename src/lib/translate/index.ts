import "server-only";
import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import { cached } from "@/lib/catalog/cache";
import { createTranslator } from "./providers";

const MAX_CHARS = 2500; // limita el gasto de cuota por sinopsis
const THIRTY_DAYS = 60 * 60 * 24 * 30;

const translator = createTranslator();

export function isTranslationEnabled() {
  return translator !== null;
}

/**
 * Traduce un texto al español con doble caché: memoria (por instancia) y la
 * caché de datos de Next.js, que en Vercel/App Hosting persiste entre
 * despliegues e instancias. Cada sinopsis se traduce como mucho una vez al mes.
 */
export async function translateToSpanish(text: string): Promise<{ text: string; translated: boolean }> {
  const source = text.trim().slice(0, MAX_CHARS);
  if (!translator || !source) return { text, translated: false };
  const hash = createHash("sha1").update(source).digest("hex");
  try {
    const result = await cached(`tr:${translator.id}:${hash}`, THIRTY_DAYS * 1000, () =>
      unstable_cache(async () => (await translator.translate([source]))[0] ?? source, ["tokivex-tr", translator.id, hash], {
        revalidate: THIRTY_DAYS,
        tags: ["traducciones"],
      })(),
    );
    return { text: result, translated: true };
  } catch (err) {
    console.error("[TokiVex] Traducción no disponible:", err);
    return { text, translated: false };
  }
}
