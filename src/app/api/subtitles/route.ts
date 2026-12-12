import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

const cache = new Map<string, { at: number; vtt: string }>();
const TTL = 7 * 24 * 60 * 60 * 1000;

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("u");
  const referer = req.nextUrl.searchParams.get("r") ?? undefined;
  if (!raw) return new Response("Falta u", { status: 400 });

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return new Response("URL no válida", { status: 400 });
  }
  if (url.protocol !== "https:") return new Response("Host no permitido", { status: 403 });

  const hit = cache.get(raw);
  if (hit && Date.now() - hit.at < TTL) {
    return new Response(hit.vtt, { headers: { "Content-Type": "text/vtt; charset=utf-8" } });
  }

  const headers: Record<string, string> = { "User-Agent": UA };
  if (referer) headers.Referer = referer;

  const res = await fetch(url, { headers, signal: AbortSignal.timeout(15000) }).catch(() => null);
  if (!res?.ok) return new Response("No se pudo descargar la pista", { status: 502 });

  let source = await res.text();
  if (!source.trimStart().startsWith("WEBVTT")) {
    source = `WEBVTT\n\n${source.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2")}`;
  }

  const lines = source.split(/\r?\n/);
  const slots: number[] = [];
  const texts: string[] = [];
  let inCue = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    if (line.includes("-->")) {
      inCue = true;
      continue;
    }
    if (!line.trim()) {
      inCue = false;
      continue;
    }
    if (inCue) {
      slots.push(i);
      texts.push(line);
    }
  }

  if (!texts.length) return new Response(source, { headers: { "Content-Type": "text/vtt; charset=utf-8" } });

  let translated: string[];
  try {
    translated = await translate(texts);
  } catch {
    return new Response(source, { headers: { "Content-Type": "text/vtt; charset=utf-8" } });
  }

  slots.forEach((slot, index) => {
    lines[slot] = translated[index] ?? lines[slot] ?? "";
  });

  const vtt = lines.join("\n");
  if (cache.size > 200) cache.clear();
  cache.set(raw, { at: Date.now(), vtt });

  return new Response(vtt, {
    headers: { "Content-Type": "text/vtt; charset=utf-8", "Cache-Control": "public, max-age=604800" },
  });
}

async function translate(texts: string[]): Promise<string[]> {
  const out: string[] = [];

  for (let i = 0; i < texts.length; i += 40) {
    const batch = texts.slice(i, i + 40);
    out.push(...(await translateBatch(batch)));
  }
  return out;
}

async function translateBatch(texts: string[]): Promise<string[]> {
  const deepl = process.env.DEEPL_API_KEY;
  if (deepl) {
    const endpoint = deepl.endsWith(":fx")
      ? "https://api-free.deepl.com/v2/translate"
      : "https://api.deepl.com/v2/translate";

    const body = new URLSearchParams({ auth_key: deepl, source_lang: "EN", target_lang: "ES" });
    for (const text of texts) body.append("text", text);

    const res = await fetch(endpoint, { method: "POST", body, signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(String(res.status));

    const json = (await res.json()) as { translations?: { text: string }[] };
    return (json.translations ?? []).map((t) => t.text);
  }

  const google = process.env.GOOGLE_TRANSLATE_API_KEY;
  if (!google) throw new Error("sin clave");

  const params = new URLSearchParams({ key: google, source: "en", target: "es", format: "text" });
  for (const text of texts) params.append("q", text);

  const res = await fetch(`https://translation.googleapis.com/language/translate/v2?${params}`, {
    method: "POST",
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(String(res.status));

  const json = (await res.json()) as { data?: { translations?: { translatedText: string }[] } };
  return (json.data?.translations ?? []).map((t) => t.translatedText);
}