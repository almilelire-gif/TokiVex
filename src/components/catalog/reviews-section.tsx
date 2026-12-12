"use client";

import { useCallback, useEffect, useId, useState } from "react";
import Link from "next/link";
import { clsx } from "clsx";
import { Eye, MessageSquareText, Pencil, Star, Trash2 } from "lucide-react";
import { useUserData } from "@/components/providers/user-data-provider";
import { formatRelative } from "@/lib/i18n/format";
import { REVIEW_LIMITS, type Review, type ReviewSort, type ReviewSummary, type Stars } from "@/lib/data/types";

const STAR_LABELS = ["", "Muy mala", "Floja", "Está bien", "Muy buena", "Obra maestra"] as const;
const SORTS: { value: ReviewSort; label: string }[] = [
  { value: "recent", label: "Más recientes" },
  { value: "best", label: "Mejor valoradas" },
  { value: "worst", label: "Peor valoradas" },
];
const EMPTY: ReviewSummary = { count: 0, average: 0, distribution: [0, 0, 0, 0, 0] };

function StarRow({ value, size = "size-4" }: { value: number; size?: string }) {
  return (
    <span className="inline-flex gap-0.5" aria-hidden>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={clsx(size, n <= Math.round(value) ? "fill-gold text-gold" : "text-subtle")} />
      ))}
    </span>
  );
}

/** Selector de 1–5 estrellas accesible (grupo de radios). */
function StarPicker({ value, onChange, disabled }: { value: Stars | 0; onChange: (s: Stars) => void; disabled?: boolean }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className="flex items-center gap-3">
      <div role="radiogroup" aria-label="Tu valoración" className="flex" onMouseLeave={() => setHover(0)}>
        {([1, 2, 3, 4, 5] as Stars[]).map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} ${n === 1 ? "estrella" : "estrellas"}: ${STAR_LABELS[n]}`}
            disabled={disabled}
            onMouseEnter={() => setHover(n)}
            onFocus={() => setHover(n)}
            onBlur={() => setHover(0)}
            onClick={() => onChange(n)}
            className="grid size-11 place-items-center rounded-lg transition hover:bg-surface-2 disabled:opacity-50"
          >
            <Star className={clsx("size-7 transition", n <= shown ? "fill-gold text-gold" : "text-subtle")} aria-hidden />
          </button>
        ))}
      </div>
      <span className="min-w-24 text-sm text-muted" aria-live="polite">
        {shown ? STAR_LABELS[shown] : "Sin valorar"}
      </span>
    </div>
  );
}

function ReviewCard({ review, mine, onEdit, onDelete }: { review: Review; mine: boolean; onEdit: () => void; onDelete: () => void }) {
  const [reveal, setReveal] = useState(false);
  const hidden = review.spoiler && !reveal;
  return (
    <li className="rounded-xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-full bg-brand-2 text-sm font-bold uppercase" aria-hidden>
            {review.authorName.slice(0, 1)}
          </span>
          <div>
            <p className="text-sm font-semibold">
              {review.authorName} {mine && <span className="text-xs font-normal text-accent-fg">(tú)</span>}
            </p>
            <p className="text-xs text-subtle">
              <time dateTime={new Date(review.updatedAt).toISOString()}>{formatRelative(review.updatedAt)}</time>
              {review.updatedAt - review.createdAt > 60_000 && " · editada"}
            </p>
          </div>
        </div>
        <span className="flex items-center gap-2">
          <StarRow value={review.rating} />
          <span className="sr-only">{review.rating} de 5 estrellas</span>
        </span>
      </div>
      {review.body && (
        <div className="mt-3">
          {review.title && <h3 className="font-bold">{review.title}</h3>}
          {hidden ? (
            <button type="button" onClick={() => setReveal(true)} className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-surface-2 p-4 text-sm text-muted hover:text-fg">
              <Eye className="size-4" aria-hidden /> Contiene spoilers. Pulsa para leerla.
            </button>
          ) : (
            <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-muted">{review.body}</p>
          )}
        </div>
      )}
      {mine && (
        <div className="mt-3 flex gap-2">
          <button type="button" className="btn btn-ghost min-h-9 px-3 text-xs" onClick={onEdit}>
            <Pencil className="size-3.5" aria-hidden /> Editar
          </button>
          <button type="button" className="btn btn-ghost min-h-9 px-3 text-xs" onClick={onDelete}>
            <Trash2 className="size-3.5" aria-hidden /> Eliminar
          </button>
        </div>
      )}
    </li>
  );
}

/** Valoraciones y reseñas de una serie, al estilo de las plataformas de streaming. */
export function ReviewsSection({ animeId }: { animeId: number }) {
  const { reviews, ready, user, auth } = useUserData();
  const formId = useId();
  const [summary, setSummary] = useState<ReviewSummary>(EMPTY);
  const [list, setList] = useState<Review[]>([]);
  const [mine, setMine] = useState<Review | null>(null);
  const [sort, setSort] = useState<ReviewSort>("recent");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ rating: 0 as Stars | 0, title: "", body: "", spoiler: false });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const fetchAll = useCallback(
    () => Promise.all([reviews.summary(animeId), reviews.list(animeId, sort, 40), reviews.getMine(animeId)]),
    [reviews, animeId, sort],
  );

  const apply = useCallback(([s, l, m]: Awaited<ReturnType<typeof fetchAll>>) => {
    setSummary(s);
    setList(l);
    setMine(m);
    if (m) setDraft({ rating: m.rating, title: m.title, body: m.body, spoiler: m.spoiler });
    setLoadError(false);
    setLoading(false);
  }, []);

  const fail = useCallback((err: unknown) => {
    console.error("[TokiVex] No se pudieron cargar las reseñas:", err);
    setLoadError(true);
    setLoading(false);
  }, []);

  /** Recarga tras guardar, borrar o reintentar. */
  const load = useCallback(() => fetchAll().then(apply, fail), [fetchAll, apply, fail]);

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    fetchAll().then(
      (r) => alive && apply(r),
      (e) => alive && fail(e),
    );
    return () => {
      alive = false;
    };
  }, [ready, fetchAll, apply, fail]);

  const submit = async (rating: Stars, withText: boolean) => {
    setBusy(true);
    setMessage(null);
    try {
      await reviews.save({
        animeId,
        rating,
        title: withText ? draft.title : (mine?.title ?? ""),
        body: withText ? draft.body : (mine?.body ?? ""),
        spoiler: withText ? draft.spoiler : (mine?.spoiler ?? false),
      });
      setEditing(false);
      setMessage({ kind: "ok", text: withText ? "Reseña publicada." : "Valoración guardada." });
      await load();
    } catch (err) {
      setMessage({ kind: "error", text: err instanceof Error && err.message ? err.message : "No se ha podido guardar. Inténtalo de nuevo." });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm("¿Eliminar tu valoración y tu reseña de esta serie?")) return;
    setBusy(true);
    try {
      await reviews.remove(animeId);
      setDraft({ rating: 0, title: "", body: "", spoiler: false });
      setMessage({ kind: "ok", text: "Valoración eliminada." });
      await load();
    } catch {
      setMessage({ kind: "error", text: "No se ha podido eliminar. Inténtalo de nuevo." });
    } finally {
      setBusy(false);
    }
  };

  const max = Math.max(1, ...summary.distribution);

  return (
    <section aria-labelledby="resenas" className="container-page mt-12">
      <h2 id="resenas" className="mb-4 text-xl font-bold">Valoraciones y reseñas</h2>

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <div className="space-y-6">
          {/* Resumen */}
          <div className="rounded-2xl border border-line bg-surface p-5">
            <div className="flex items-end gap-3">
              <p className="font-display text-5xl font-extrabold leading-none">{summary.count ? summary.average.toLocaleString("es-ES", { maximumFractionDigits: 1, minimumFractionDigits: 1 }) : "–"}</p>
              <div className="pb-1">
                <StarRow value={summary.average} />
                <p className="mt-1 text-xs text-subtle">
                  {summary.count === 1 ? "1 valoración" : `${summary.count.toLocaleString("es-ES")} valoraciones`}
                </p>
              </div>
            </div>
            <ul className="mt-4 space-y-1.5" aria-label="Reparto de valoraciones">
              {[5, 4, 3, 2, 1].map((n) => {
                const c = summary.distribution[n - 1] ?? 0;
                return (
                  <li key={n} className="flex items-center gap-2 text-xs text-muted">
                    <span className="w-3 text-right">{n}</span>
                    <Star className="size-3 fill-gold text-gold" aria-hidden />
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-3">
                      <span className="block h-full rounded-full bg-gold" style={{ width: `${(c / max) * 100}%` }} />
                    </span>
                    <span className="w-8 text-right tabular-nums">{c}</span>
                    <span className="sr-only">{`${c} con ${n} estrellas`}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Tu valoración */}
          <div className="rounded-2xl border border-line bg-surface p-5">
            <h3 className="text-base font-bold">Tu valoración</h3>
            <div className="mt-2">
              <StarPicker
                value={draft.rating}
                disabled={busy || !ready}
                onChange={(s) => {
                  setDraft((d) => ({ ...d, rating: s }));
                  if (!editing) void submit(s, false);
                }}
              />
            </div>
            {!editing && (
              <button type="button" className="btn btn-outline mt-3 w-full" onClick={() => setEditing(true)} disabled={!ready}>
                <MessageSquareText className="size-4" aria-hidden /> {mine?.body ? "Editar mi reseña" : "Escribir una reseña"}
              </button>
            )}
            {!reviews.isPublic && (
              <p className="mt-3 text-xs text-subtle">
                {auth.supportsAccounts ? (
                  <>
                    Sin sesión, tu valoración se guarda solo en este dispositivo.{" "}
                    <Link href="/cuenta" className="font-semibold text-accent-fg hover:underline">Inicia sesión</Link> para publicarla.
                  </>
                ) : (
                  "Las cuentas no están activadas: tu valoración se guarda solo en este dispositivo."
                )}
              </p>
            )}
            {message && (
              <p role={message.kind === "error" ? "alert" : "status"} className={clsx("mt-3 text-sm", message.kind === "error" ? "text-live" : "text-accent-fg")}>
                {message.text}
              </p>
            )}
          </div>
        </div>

        <div className="min-w-0">
          {editing && (
            <form
              aria-labelledby={`${formId}-t`}
              className="mb-6 space-y-3 rounded-2xl border border-line bg-surface p-5"
              onSubmit={(e) => {
                e.preventDefault();
                if (!draft.rating) {
                  setMessage({ kind: "error", text: "Elige de 1 a 5 estrellas antes de publicar." });
                  return;
                }
                void submit(draft.rating, true);
              }}
            >
              <h3 id={`${formId}-t`} className="text-base font-bold">{mine?.body ? "Editar reseña" : "Escribe tu reseña"}</h3>
              <div>
                <label htmlFor={`${formId}-title`} className="mb-1 block text-sm text-muted">Título</label>
                <input
                  id={`${formId}-title`}
                  className="field"
                  maxLength={REVIEW_LIMITS.title}
                  value={draft.title}
                  onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                  placeholder="Resume tu opinión en una frase"
                />
              </div>
              <div>
                <label htmlFor={`${formId}-body`} className="mb-1 block text-sm text-muted">Reseña</label>
                <textarea
                  id={`${formId}-body`}
                  className="field min-h-36 py-3"
                  maxLength={REVIEW_LIMITS.body}
                  required
                  value={draft.body}
                  onChange={(e) => setDraft((d) => ({ ...d, body: e.target.value }))}
                  placeholder="¿Qué te ha parecido? Sé respetuoso y evita destripar la trama (o marca la casilla de spoilers)."
                />
                <p className="mt-1 text-right text-xs text-subtle">{draft.body.length}/{REVIEW_LIMITS.body}</p>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="size-4 accent-accent" checked={draft.spoiler} onChange={(e) => setDraft((d) => ({ ...d, spoiler: e.target.checked }))} />
                Contiene spoilers
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {reviews.isPublic ? "Publicar reseña" : "Guardar reseña"}
                </button>
                <button type="button" className="btn btn-ghost border border-line" onClick={() => setEditing(false)}>Cancelar</button>
              </div>
            </form>
          )}

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted">{reviews.isPublic ? "Reseñas de la comunidad" : "Tus reseñas en este dispositivo"}</p>
            <label className="flex items-center gap-2 text-sm text-muted">
              Ordenar
              <select className="field min-h-9 w-auto py-1" value={sort} onChange={(e) => {
                setLoading(true);
                setSort(e.target.value as ReviewSort);
              }}>
                {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </label>
          </div>

          {loading ? (
            <div className="h-32 animate-shimmer rounded-xl bg-[linear-gradient(90deg,var(--color-surface)_0%,var(--color-surface-2)_50%,var(--color-surface)_100%)]" aria-label="Cargando reseñas" />
          ) : loadError ? (
            <p role="alert" className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">
              No se han podido cargar las reseñas.{" "}
              <button type="button" className="font-semibold text-accent-fg hover:underline" onClick={() => {
                  setLoading(true);
                  void load();
                }}>Reintentar</button>
            </p>
          ) : list.filter((r) => r.body).length === 0 ? (
            <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">
              Todavía no hay reseñas. ¡Sé el primero en contar qué te ha parecido!
            </p>
          ) : (
            <ul className="space-y-3">
              {list
                .filter((r) => r.body)
                .map((r) => (
                  <ReviewCard
                    key={r.uid}
                    review={r}
                    mine={r.uid === user.uid}
                    onEdit={() => setEditing(true)}
                    onDelete={() => void remove()}
                  />
                ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
