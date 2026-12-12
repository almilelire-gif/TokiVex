import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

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

  const local = /^(localhost|127\.|10\.|192\.168\.|169\.254\.)/.test(url.hostname);
  if (url.protocol !== "https:" || local) return new Response("Host no permitido", { status: 403 });

  const headers: Record<string, string> = { "User-Agent": UA, Accept: "*/*" };
  if (referer) headers.Referer = referer;

  const range = req.headers.get("range");
  if (range) headers.Range = range;

  const upstream = await fetch(url, {
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  }).catch(() => null);

  if (!upstream) return new Response("Origen inaccesible", { status: 502 });
  if (!upstream.ok && upstream.status !== 206) return new Response(upstream.body, { status: upstream.status });

  const contentType = upstream.headers.get("content-type") ?? "";
  if (/mpegurl/i.test(contentType) || url.pathname.endsWith(".m3u8")) {
    const rewrite = (uri: string) => proxyUrl(new URL(uri, url).toString(), referer);
    const body = (await upstream.text())
      .split("\n")
      .map((line) => {
        const trimmed = line.trim();
        if (!trimmed) return line;
        if (trimmed.startsWith("#")) {
          return line.replace(/URI="([^"]+)"/g, (_match, uri: string) => `URI="${rewrite(uri)}"`);
        }
        return rewrite(trimmed);
      })
      .join("\n");

    return new Response(body, {
      headers: {
        "Content-Type": "application/vnd.apple.mpegurl; charset=utf-8",
        "Cache-Control": "public, max-age=5",
      },
    });
  }

  const out = new Headers();
  for (const name of ["content-type", "content-length", "content-range", "accept-ranges"]) {
    const value = upstream.headers.get(name);
    if (value) out.set(name, value);
  }
  out.set("Cache-Control", "public, max-age=86400, immutable");

  return new Response(upstream.body, { status: upstream.status, headers: out });
}

function proxyUrl(url: string, referer?: string): string {
  const params = new URLSearchParams({ u: url });
  if (referer) params.set("r", referer);
  return `/api/proxy?${params.toString()}`;
}