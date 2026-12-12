/**
 * Proveedores de traducción automática inglés → español de España.
 * AniList solo ofrece sinopsis en inglés; con una clave configurada se
 * traducen en el servidor. Sin clave, se muestra el texto original.
 */

export interface Translator {
  readonly id: string;
  translate(texts: string[]): Promise<string[]>;
}

type FetchLike = typeof fetch;

/** DeepL: "ES" es español de España. Las claves gratuitas terminan en ":fx". */
export function deeplTranslator(apiKey: string, fetchImpl: FetchLike = fetch): Translator {
  const endpoint = apiKey.endsWith(":fx") ? "https://api-free.deepl.com/v2/translate" : "https://api.deepl.com/v2/translate";
  return {
    id: "deepl",
    async translate(texts) {
      const res = await fetchImpl(endpoint, {
        method: "POST",
        headers: { Authorization: `DeepL-Auth-Key ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ text: texts, source_lang: "EN", target_lang: "ES", preserve_formatting: true }),
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) throw new Error(`DeepL respondió ${res.status}`);
      const json = (await res.json()) as { translations?: { text: string }[] };
      const out = json.translations?.map((t) => t.text) ?? [];
      if (out.length !== texts.length) throw new Error("Respuesta de DeepL incompleta");
      return out;
    },
  };
}

/** Google Cloud Translation API v2 (clave de API). */
export function googleTranslator(apiKey: string, fetchImpl: FetchLike = fetch): Translator {
  return {
    id: "google",
    async translate(texts) {
      const res = await fetchImpl(`https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(apiKey)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: texts, source: "en", target: "es", format: "text" }),
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) throw new Error(`Google Translate respondió ${res.status}`);
      const json = (await res.json()) as { data?: { translations?: { translatedText: string }[] } };
      const out = json.data?.translations?.map((t) => t.translatedText) ?? [];
      if (out.length !== texts.length) throw new Error("Respuesta de Google Translate incompleta");
      return out;
    },
  };
}

export function createTranslator(env: Record<string, string | undefined> = process.env, fetchImpl?: FetchLike): Translator | null {
  if (env.DEEPL_API_KEY) return deeplTranslator(env.DEEPL_API_KEY, fetchImpl);
  if (env.GOOGLE_TRANSLATE_API_KEY) return googleTranslator(env.GOOGLE_TRANSLATE_API_KEY, fetchImpl);
  return null;
}
