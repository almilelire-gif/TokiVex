"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Search, X } from "lucide-react";
import { clsx } from "clsx";
import type { MediaSummary } from "@/lib/catalog/types";
import { mediaMeta } from "./media-card";

/** Buscador con sugerencias (combobox accesible: flechas, Intro y Escape). */
export function SearchBox({ defaultValue = "", autoFocus = false, className }: { defaultValue?: string; autoFocus?: boolean; className?: string }) {
  const router = useRouter();
  const listId = useId();
  const [q, setQ] = useState(defaultValue);
  const [results, setResults] = useState<MediaSummary[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const boxRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const query = q.trim();
    if (query.length < 2) return; // la lista solo se muestra con 2+ caracteres
    const ctrl = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/buscar?q=${encodeURIComponent(query)}`, { signal: ctrl.signal });
        const json = res.ok ? ((await res.json()) as { results: MediaSummary[] }) : { results: [] };
        setResults(json.results);
        setActive(-1);
      } catch {
        /* cancelada o sin red */
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => {
      ctrl.abort();
      window.clearTimeout(timer);
    };
  }, [q]);

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  const goTo = (m: MediaSummary) => {
    setOpen(false);
    router.push(`/anime/${m.id}`);
  };

  const showList = open && q.trim().length >= 2;

  return (
    <form
      ref={boxRef}
      role="search"
      action="/explorar"
      className={clsx("relative", className)}
      onSubmit={(e) => {
        e.preventDefault();
        const sel = results[active];
        if (sel) return goTo(sel);
        setOpen(false);
        router.push(`/explorar?q=${encodeURIComponent(q.trim())}`);
      }}
    >
      <label htmlFor={`${listId}-input`} className="sr-only">Buscar anime</label>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-subtle" aria-hidden />
      <input
        id={`${listId}-input`}
        name="q"
        type="search"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-opt-${active}` : undefined}
        autoComplete="off"
        enterKeyHint="search"
        autoFocus={autoFocus}
        placeholder="Buscar series y películas…"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, results.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, -1));
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        className="field h-11 min-h-0 rounded-full pl-10 pr-10 [&::-webkit-search-cancel-button]:hidden"
      />
      {loading ? (
        <LoaderCircle className="absolute right-3 top-1/2 size-5 -translate-y-1/2 animate-spin text-subtle" aria-label="Buscando" />
      ) : (
        q && (
          <button type="button" onClick={() => setQ("")} className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-subtle hover:text-fg" aria-label="Borrar búsqueda">
            <X className="size-4" aria-hidden />
          </button>
        )
      )}
      {showList && (
        <ul id={listId} role="listbox" aria-label="Sugerencias" className="absolute inset-x-0 top-[calc(100%+0.5rem)] z-50 max-h-[70vh] overflow-y-auto rounded-xl border border-line bg-surface p-1.5 shadow-2xl">
          {results.length === 0 && !loading && <li className="px-3 py-4 text-sm text-muted">Sin resultados para «{q.trim()}».</li>}
          {results.map((m, i) => (
            <li
              key={m.id}
              id={`${listId}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => goTo(m)}
              className={clsx("flex cursor-pointer items-center gap-3 rounded-lg p-2", i === active ? "bg-surface-3" : "hover:bg-surface-2")}
            >
              <img src={m.cover} alt="" className="h-14 w-10 shrink-0 rounded object-cover" loading="lazy" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{m.title}</span>
                <span className="block truncate text-xs text-subtle">{mediaMeta(m)}</span>
              </span>
            </li>
          ))}
          {results.length > 0 && (
            <li role="presentation" className="border-t border-line pt-1">
              <button type="submit" className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-accent-fg hover:bg-surface-2">
                Ver todos los resultados de «{q.trim()}»
              </button>
            </li>
          )}
        </ul>
      )}
    </form>
  );
}
