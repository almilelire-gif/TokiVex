"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { useUserData } from "@/components/providers/user-data-provider";
import type { ProgressEntry } from "@/lib/data/types";
import { formatDuration } from "@/lib/i18n/format";
import { RailScroller } from "./rail-scroller";

/** "Continuar viendo": último episodio de cada serie, con barra de progreso. */
export function ContinueWatching({ title = "Continuar viendo", showEmpty = false }: { title?: string; showEmpty?: boolean }) {
  const { repo, revision, ready } = useUserData();
  const [items, setItems] = useState<ProgressEntry[] | null>(null);

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    repo.listContinueWatching(20).then((r) => alive && setItems(r)).catch(() => alive && setItems([]));
    return () => {
      alive = false;
    };
  }, [repo, revision, ready]);

  if (!items) return null;
  if (!items.length) {
    return showEmpty ? (
      <p className="rounded-xl border border-dashed border-line p-8 text-center text-muted">
        Todavía no has visto ningún episodio. Cuando empieces una serie, aparecerá aquí para que la retomes.
      </p>
    ) : null;
  }

  return (
    <section aria-labelledby="continuar" className="container-page mt-8">
      <h2 id="continuar" className="mb-3 text-lg font-bold uppercase tracking-wide md:text-xl">{title}</h2>
      <RailScroller label={title}>
        <ul className="rail auto-cols-[72%] sm:auto-cols-[45%] md:auto-cols-[31%] lg:auto-cols-[23%] 2xl:auto-cols-[19%]">
          {items.map((p) => {
            const next = p.completed ? p.episode + 1 : p.episode;
            const pct = p.completed ? 100 : Math.min(100, Math.round((p.position / Math.max(1, p.duration)) * 100));
            return (
              <li key={p.animeId}>
                <Link href={`/ver/${p.animeId}/${next}`} className="group block">
                  <div className="relative aspect-video overflow-hidden rounded-[var(--radius-card)] bg-surface-2 ring-1 ring-white/5 group-hover:ring-2 group-hover:ring-accent-fg">
                    <img src={p.cover} alt="" loading="lazy" className="size-full object-cover object-[50%_25%] opacity-80 transition group-hover:opacity-100" />
                    <span className="absolute inset-0 flex items-center justify-center">
                      <span className="flex size-12 items-center justify-center rounded-full bg-ink/70 backdrop-blur transition group-hover:scale-110 group-hover:bg-accent">
                        <Play className="size-5 fill-current" aria-hidden />
                      </span>
                    </span>
                    <span className="absolute bottom-2 left-2 rounded bg-ink/80 px-1.5 py-0.5 text-[11px] font-semibold">
                      {p.completed ? `Siguiente: E${next}` : `E${p.episode} · quedan ${formatDuration(p.duration - p.position)}`}
                    </span>
                    <span className="absolute inset-x-0 bottom-0 h-1 bg-white/20" aria-hidden>
                      <span className="block h-full bg-accent-fg" style={{ width: `${pct}%` }} />
                    </span>
                  </div>
                  <h3 className="mt-2 truncate text-sm font-semibold group-hover:text-accent-fg">{p.title}</h3>
                  <p className="text-xs text-subtle">Episodio {p.episode}{p.completed ? " · visto" : ` · ${pct} %`}</p>
                </Link>
              </li>
            );
          })}
        </ul>
      </RailScroller>
    </section>
  );
}
