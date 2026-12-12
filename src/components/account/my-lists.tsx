"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Trash2 } from "lucide-react";
import { useUserData } from "@/components/providers/user-data-provider";
import { ContinueWatching } from "@/components/catalog/continue-watching";
import type { WatchlistItem, WatchStatus } from "@/lib/data/types";
import { WATCH_STATUS_ES } from "@/lib/i18n/es";

const FILTERS: Array<WatchStatus | "all"> = ["all", "watching", "planned", "completed", "dropped"];

function Watchlist() {
  const { repo, ready, revision, notifyChange } = useUserData();
  const [items, setItems] = useState<WatchlistItem[] | null>(null);
  const [filter, setFilter] = useState<WatchStatus | "all">("all");

  useEffect(() => {
    if (ready) repo.listWatchlist().then(setItems).catch(() => setItems([]));
  }, [repo, ready, revision]);

  if (!items) return <div className="skeleton h-64" aria-label="Cargando tu lista" />;
  if (!items.length) {
    return (
      <div className="rounded-xl border border-dashed border-line p-10 text-center">
        <p className="font-semibold">Tu lista está vacía</p>
        <p className="mt-1 text-sm text-muted">Pulsa el icono de marcador en cualquier serie para guardarla aquí.</p>
        <Link href="/explorar" className="btn btn-primary mt-5">Explorar anime</Link>
      </div>
    );
  }

  const shown = filter === "all" ? items : items.filter((i) => i.status === filter);

  return (
    <>
      <ul className="rail mb-5 auto-cols-max" aria-label="Filtrar por estado">
        {FILTERS.map((f) => (
          <li key={f}>
            <button type="button" className="chip" aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {f === "all" ? `Todas (${items.length})` : `${WATCH_STATUS_ES[f]} (${items.filter((i) => i.status === f).length})`}
            </button>
          </li>
        ))}
      </ul>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8">
        {shown.map((item) => (
          <li key={item.animeId}>
            <Link href={`/anime/${item.animeId}`} className="group block">
              <div className="aspect-[2/3] overflow-hidden rounded-[var(--radius-card)] bg-surface-2 ring-1 ring-white/5 group-hover:ring-2 group-hover:ring-accent-fg">
                <img src={item.cover} alt="" loading="lazy" className="size-full object-cover" />
              </div>
              <h2 className="mt-2 line-clamp-2 font-sans text-sm font-semibold group-hover:text-accent-fg">{item.title}</h2>
            </Link>
            <div className="mt-2 flex items-center gap-1.5">
              <label className="sr-only" htmlFor={`st-${item.animeId}`}>Estado de {item.title}</label>
              <select
                id={`st-${item.animeId}`}
                value={item.status}
                className="field h-9 min-h-0 flex-1 px-2 text-sm"
                onChange={async (e) => {
                  await repo.upsertWatchlistItem({ animeId: item.animeId, title: item.title, cover: item.cover, status: e.target.value as WatchStatus });
                  notifyChange();
                }}
              >
                {Object.entries(WATCH_STATUS_ES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
              <button
                type="button"
                className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-line text-subtle hover:border-live hover:text-live"
                aria-label={`Quitar ${item.title} de Mis listas`}
                onClick={async () => {
                  await repo.removeWatchlistItem(item.animeId);
                  notifyChange();
                }}
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export function MyLists() {
  const params = useSearchParams();
  const router = useRouter();
  const { user } = useUserData();
  const tab = params.get("tab") === "historial" ? "historial" : "lista";

  return (
    <>
      <div role="tablist" aria-label="Secciones" className="mb-6 flex gap-6 border-b border-line">
        {(
          [
            ["lista", "Mi lista"],
            ["historial", "Continuar viendo"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            type="button"
            aria-selected={tab === key}
            onClick={() => router.replace(key === "lista" ? "/mis-listas" : "/mis-listas?tab=historial", { scroll: false })}
            className={`relative min-h-12 text-sm font-bold uppercase tracking-wide ${tab === key ? "text-fg" : "text-subtle hover:text-fg"}`}
          >
            {label}
            {tab === key && <span className="absolute inset-x-0 -bottom-px h-[3px] rounded-t bg-accent-fg" />}
          </button>
        ))}
      </div>
      {user.isLocal && (
        <p className="mb-5 rounded-lg border border-line bg-surface px-4 py-3 text-sm text-muted">
          Estás usando un perfil local: estos datos solo existen en este dispositivo.{" "}
          <Link href="/cuenta" className="font-semibold text-accent-fg hover:underline">Inicia sesión</Link> para sincronizarlos.
        </p>
      )}
      <div role="tabpanel">
        {tab === "lista" ? <Watchlist /> : <div className="-mx-4 md:-mx-8 xl:-mx-14"><ContinueWatching title="Historial reciente" showEmpty /></div>}
      </div>
    </>
  );
}
