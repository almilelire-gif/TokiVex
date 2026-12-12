"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { useUserData } from "@/components/providers/user-data-provider";
import type { ExternalLink as Link } from "@/lib/catalog/types";
import { mergeWatchOptions, type SavedWatchLink } from "@/lib/watch-links/repository";
import { OFFICIAL_SERVICES, MAX_WATCH_LINK_URL } from "@/lib/watch-links/services";

const ACCEPTED = OFFICIAL_SERVICES.filter((s) => s.domains.length).map((s) => s.name).join(", ");

/**
 * "Dónde verlo legalmente": servicios oficiales según AniList más los enlaces
 * que el usuario ha guardado (en el dispositivo o en su cuenta). TokiVex no
 * reproduce ese contenido: el enlace abre la ficha en el servicio oficial.
 */
export function WhereToWatch({ animeId, links }: { animeId: number; links: Pick<Link, "site" | "url">[] }) {
  const { watchLinks, ready, revision, notifyChange } = useUserData();
  const formId = useId();
  const [saved, setSaved] = useState<SavedWatchLink[]>([]);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    watchLinks
      .list(animeId)
      .then((l) => !cancelled && setSaved(l))
      .catch((err) => console.warn("[TokiVex] No se pudieron cargar los enlaces guardados:", err));
    return () => {
      cancelled = true;
    };
  }, [watchLinks, animeId, ready, revision]);

  const options = useMemo(() => mergeWatchOptions(links, saved), [links, saved]);

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await watchLinks.save(animeId, draft);
      setDraft("");
      setAdding(false);
      notifyChange();
    } catch (err) {
      setError(err instanceof Error && !/permission|firestore/i.test(err.message) ? err.message : "No se ha podido guardar el enlace. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  async function onRemove(link: SavedWatchLink) {
    try {
      await watchLinks.remove(animeId, link.serviceId);
      notifyChange();
    } catch (err) {
      console.warn("[TokiVex] No se pudo quitar el enlace:", err);
    }
  }

  return (
    <section aria-labelledby={`${formId}-h`} className="rounded-2xl border border-line bg-surface p-5">
      <h2 id={`${formId}-h`} className="text-base font-bold">Dónde verlo legalmente</h2>
      <p className="mt-1 text-xs text-subtle">
        Se abre en el servicio oficial, con tu cuenta. El catálogo puede variar en España.
      </p>

      {options.length > 0 ? (
        <ul className="mt-4 space-y-2">
          {options.map((o) => {
            const own = o.source === "saved" ? saved.find((s) => s.serviceId === o.service.id) : undefined;
            return (
              <li key={o.service.id} className="flex items-center gap-2">
                <a
                  href={o.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 text-sm font-semibold hover:border-subtle"
                >
                  <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ backgroundColor: o.service.color }} />
                  <span className="truncate">{o.service.name}</span>
                  {own && <span className="shrink-0 text-xs font-normal text-subtle">· tu enlace</span>}
                  {!o.service.availableInSpain && <span className="shrink-0 text-xs font-normal text-subtle">· fuera de España</span>}
                  <ExternalLink className="ml-auto size-3.5 shrink-0 text-subtle" aria-hidden />
                  <span className="sr-only">(se abre en una pestaña nueva)</span>
                </a>
                {own && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon min-h-11"
                    onClick={() => void onRemove(own)}
                    aria-label={`Quitar tu enlace de ${o.service.name}`}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-muted">No conocemos ningún servicio oficial para esta serie. Si sabes dónde está, añade el enlace.</p>
      )}

      {adding ? (
        <form className="mt-4 space-y-2" onSubmit={onSave}>
          <label htmlFor={`${formId}-url`} className="block text-sm text-muted">Enlace a la serie en un servicio oficial</label>
          <input
            id={`${formId}-url`}
            className="field"
            type="url"
            inputMode="url"
            autoComplete="off"
            required
            maxLength={MAX_WATCH_LINK_URL}
            placeholder="https://www.crunchyroll.com/es/series/…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-describedby={`${formId}-hint`}
            aria-invalid={error ? true : undefined}
          />
          <p id={`${formId}-hint`} className="text-xs text-subtle">Admitidos: {ACCEPTED}.</p>
          {error && <p role="alert" className="text-sm text-gold">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" className="btn btn-primary" disabled={busy || !ready}>Guardar enlace</button>
            <button type="button" className="btn btn-ghost border border-line" onClick={() => { setAdding(false); setError(null); }}>Cancelar</button>
          </div>
        </form>
      ) : (
        <button type="button" className="btn btn-ghost mt-3 min-h-9 px-3 text-xs" onClick={() => setAdding(true)} disabled={!ready}>
          <Plus className="size-4" aria-hidden /> Añadir enlace oficial
        </button>
      )}
    </section>
  );
}
