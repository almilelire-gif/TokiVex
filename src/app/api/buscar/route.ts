import { NextResponse, type NextRequest } from "next/server";
import { getSuggestions } from "@/lib/catalog";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  try {
    const results = await getSuggestions(q);
    return NextResponse.json({ results }, { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1200" } });
  } catch (err) {
    console.error("[TokiVex] Sugerencias:", err);
    return NextResponse.json({ results: [], error: "Catálogo no disponible" }, { status: 503 });
  }
}
