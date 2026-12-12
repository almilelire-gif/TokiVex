"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Lock, Play } from "lucide-react";
import { clsx } from "clsx";
import { useUserData } from "@/components/providers/user-data-provider";
import type { ProgressEntry } from "@/lib/data/types";

export type SerializableAvailability = { kind: "all" } | { kind: "list"; episodes: number[] } | { kind: "none" };

interface Props {
  animeId: number;
  total: number;
  availability: SerializableAvailability;
  currentEpisode?: number;
  compact?: boolean;
}

const PAGE = 50;

/** Lista de episodios con disponibilidad, progreso y episodios vistos. */
export function EpisodeList({ animeId, total, availability, currentEpisode, compact = false }: Props) {
  const { repo, revision, ready } = useUserData();
  const [progress, setProgress] = useState<Map<number, ProgressEntry>>(new Map());
  const initialPage = currentEpisode ? Math.floor((currentEpisode - 1) / PAGE) : 0;
  const [page, setPage] = useState(initialPage);

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    repo
      .listAnimeProgress(animeId)
      .then((list) => alive && setProgress(new Map(list.map((p) => [p.episode, p]))))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [repo, animeId, revision, ready]);

  const availableSet = availability.kind === "list" ? new Set(availability.episodes) : null;
  const available = (ep: number) => availability.kind === "all" || Boolean(availableSet?.has(ep));

  if (total <= 0) {
    return <p className="rounded-xl border border-dashed border-line p-6 text-center text-muted">Aún no hay episodios publicados.</p>;
  }

  const pages = Math.ceil(total / PAGE);
  const from = page * PAGE + 1;
  const to = Math.min(total, from + PAGE - 1);
  const episodes = Array.from({ length: to - from + 1 }, (_, i) => from + i);

  return (
    <div>
      {pages > 1 && (
        <div className="rail mb-4 auto-cols-max" role="tablist" aria-label="Rangos de episodios">
          {Array.from({ length: pages }, (_, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === page}
              onClick={() => setPage(i)}
              className="chip"
            >
              {i * PAGE + 1}–{Math.min(total, (i + 1) * PAGE)}
            </button>
          ))}
        </div>
      )}
      <ol className={clsx("grid gap-2", compact ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3")}>
        {episodes.map((ep) => {
          const p = progress.get(ep);
          const isAvailable = available(ep);
          const isCurrent = ep === currentEpisode;
          const pct = p ? (p.completed ? 100 : Math.round((p.position / Math.max(1, p.duration)) * 100)) : 0;
          const inner = (
            <>
              <span
                className={clsx(
                  "flex size-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold",
                  isCurrent ? "bg-accent text-white" : p?.completed ? "bg-surface-3 text-accent-fg" : "bg-surface-3 text-muted",
                )}
              >
                {p?.completed && !isCurrent ? <Check className="size-5" aria-hidden /> : ep}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">Episodio {ep}</span>
                <span className="block text-xs text-subtle">
                  {isCurrent ? "Reproduciendo" : !isAvailable ? "No disponible en TokiVex" : p?.completed ? "Visto" : p ? `Visto un ${pct} %` : "Sin ver"}
                </span>
              </span>
              {isAvailable ? (
                <Play className="size-4 shrink-0 text-subtle group-hover:text-accent-fg" aria-hidden />
              ) : (
                <Lock className="size-4 shrink-0 text-subtle" aria-hidden />
              )}
              {p && !p.completed && (
                <span className="absolute inset-x-3 bottom-0 h-0.5 overflow-hidden rounded bg-white/10" aria-hidden>
                  <span className="block h-full bg-accent-fg" style={{ width: `${pct}%` }} />
                </span>
              )}
            </>
          );
          const cls = clsx(
            "group relative flex min-h-14 items-center gap-3 rounded-xl border px-3 py-2 transition",
            isCurrent ? "border-accent-fg bg-surface-2" : "border-line bg-surface",
            isAvailable ? "hover:border-subtle hover:bg-surface-2" : "opacity-60",
          );
          return (
            <li key={ep}>
              {isAvailable ? (
                <Link href={`/ver/${animeId}/${ep}`} className={cls} aria-current={isCurrent ? "page" : undefined}>
                  {inner}
                </Link>
              ) : (
                <div className={cls} aria-disabled="true">{inner}</div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
