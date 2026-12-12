import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import { searchMedia, type SearchFilters } from "@/lib/catalog";
import { FILTER_GENRES, FORMATS_ES, GENRES_ES, SEASONS_ES, SORTS_ES, STATUS_ES } from "@/lib/i18n/es";
import { MediaCard } from "@/components/catalog/media-card";
import { PageShell } from "@/components/ui/page-shell";
import { CatalogUnavailable } from "@/components/ui/catalog-unavailable";

export const metadata: Metadata = {
  title: "Explorar anime",
  description: "Busca y filtra anime por género, formato, estado y temporada.",
  alternates: { canonical: "/explorar" },
};

type SP = Record<string, string | string[] | undefined>;

function pick(sp: SP, key: string, allowed?: readonly string[]) {
  const v = sp[key];
  const s = Array.isArray(v) ? v[0] : v;
  if (!s) return undefined;
  if (allowed && !allowed.includes(s)) return undefined;
  return s.slice(0, 80);
}

function hrefWith(base: SearchFilters, patch: Partial<SearchFilters>) {
  const merged = { ...base, ...patch };
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(merged)) if (v !== undefined && v !== "" && !(k === "page" && v === 1)) qs.set(k, String(v));
  const s = qs.toString();
  return s ? `/explorar?${s}` : "/explorar";
}

export default async function ExplorePage({ searchParams }: { searchParams: Promise<SP> }) {
  await connection();
  const sp = await searchParams;
  const year = Number(pick(sp, "year"));
  const filters: SearchFilters = {
    q: pick(sp, "q"),
    genre: pick(sp, "genre", Object.keys(GENRES_ES)),
    format: pick(sp, "format", Object.keys(FORMATS_ES)),
    status: pick(sp, "status", Object.keys(STATUS_ES)),
    season: pick(sp, "season", Object.keys(SEASONS_ES)),
    year: Number.isInteger(year) && year > 1940 && year < 2100 ? year : undefined,
    sort: pick(sp, "sort", Object.keys(SORTS_ES)),
    page: Math.max(1, Math.min(500, Number(pick(sp, "page")) || 1)),
  };
  const autoFocus = pick(sp, "buscar") === "1";
  const activeFilters = [filters.format, filters.status, filters.season, filters.year, filters.sort].filter(Boolean).length;

  const data = await searchMedia(filters).catch((err) => {
    console.error("[TokiVex] Búsqueda:", err);
    return null;
  });

  const thisYear = new Date().getFullYear() + 1;
  const years = Array.from({ length: 40 }, (_, i) => thisYear - i);
  const { page: _p, ...noPage } = filters; // eslint-disable-line @typescript-eslint/no-unused-vars

  return (
    <PageShell
      title={filters.q ? `Resultados de «${filters.q}»` : "Explorar"}
      description={data ? `${data.total.toLocaleString("es-ES")} títulos` : undefined}
    >
      <form action="/explorar" method="get" className="rounded-2xl border border-line bg-surface p-3 md:p-4" role="search">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <label htmlFor="q" className="sr-only">Buscar por título</label>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-subtle" aria-hidden />
            <input id="q" name="q" type="search" defaultValue={filters.q} placeholder="Título de la serie o película…" autoFocus={autoFocus} enterKeyHint="search" className="field pl-10" />
          </div>
          <button type="submit" className="btn btn-primary btn-icon md:px-5" aria-label="Buscar">
            <Search className="size-5 md:hidden" aria-hidden />
            <span className="hidden md:inline">Buscar</span>
          </button>
        </div>
        <details className="group mt-3" open={activeFilters > 0}>
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-semibold text-muted hover:text-fg [&::-webkit-details-marker]:hidden">
            <SlidersHorizontal className="size-4" aria-hidden />
            Filtros{activeFilters > 0 && <span className="rounded-full bg-accent px-2 text-xs text-white">{activeFilters}</span>}
            <ChevronDown className="size-4 transition group-open:rotate-180" aria-hidden />
          </summary>
          <div className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-5">
            {(
              [
                ["format", "Formato", FORMATS_ES, filters.format],
                ["status", "Estado", STATUS_ES, filters.status],
                ["season", "Temporada", SEASONS_ES, filters.season],
                ["sort", "Ordenar por", SORTS_ES, filters.sort],
              ] as const
            ).map(([name, label, dict, value]) => (
              <div key={name}>
                <label htmlFor={name} className="mb-1 block text-xs font-medium text-subtle">{label}</label>
                <select id={name} name={name} defaultValue={value ?? ""} className="field">
                  <option value="">{name === "sort" ? (filters.q ? "Relevancia" : "Más populares") : "Todos"}</option>
                  {Object.entries(dict).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
              </div>
            ))}
            <div>
              <label htmlFor="year" className="mb-1 block text-xs font-medium text-subtle">Año</label>
              <select id="year" name="year" defaultValue={filters.year ?? ""} className="field">
                <option value="">Todos</option>
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <button type="submit" className="btn btn-primary flex-1 md:flex-none">Aplicar filtros</button>
            <Link href="/explorar" className="btn btn-ghost">Limpiar</Link>
          </div>
        </details>
        {filters.genre && <input type="hidden" name="genre" value={filters.genre} />}
      </form>

      <nav aria-label="Géneros" className="mt-5">
        <ul className="rail auto-cols-max">
          <li><Link href={hrefWith(noPage, { genre: undefined })} aria-current={!filters.genre} className="chip">Todos</Link></li>
          {FILTER_GENRES.map((g) => (
            <li key={g}>
              <Link href={hrefWith(noPage, { genre: g })} aria-current={filters.genre === g} className="chip">{GENRES_ES[g]}</Link>
            </li>
          ))}
        </ul>
      </nav>

      {!data ? (
        <CatalogUnavailable retryHref={hrefWith(filters, {})} />
      ) : data.results.length === 0 ? (
        <div className="my-16 text-center">
          <p className="text-lg font-semibold">No hemos encontrado nada</p>
          <p className="mt-1 text-muted">Prueba con otro título o quita algún filtro.</p>
        </div>
      ) : (
        <>
          <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8">
            {data.results.map((m, i) => (
              <li key={m.id}><MediaCard media={m} priority={i < 6} /></li>
            ))}
          </ul>
          <nav aria-label="Paginación" className="mt-10 flex items-center justify-center gap-3">
            {data.page > 1 && <Link className="btn btn-ghost border border-line" href={hrefWith(filters, { page: data.page - 1 })}>Anterior</Link>}
            <span className="text-sm text-muted">Página {data.page}</span>
            {data.hasNextPage && <Link className="btn btn-primary" href={hrefWith(filters, { page: data.page + 1 })}>Siguiente</Link>}
          </nav>
        </>
      )}
    </PageShell>
  );
}
