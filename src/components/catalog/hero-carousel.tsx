"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Info, Play } from "lucide-react";
import { clsx } from "clsx";
import type { MediaSummary } from "@/lib/catalog/types";
import { GENRES_ES, t } from "@/lib/i18n/es";
import { ScoreBadge } from "./badges";
import { mediaMeta } from "./media-card";
import { WatchlistButton } from "./watchlist-button";

const INTERVAL = 8000;

/** Banner destacado de portada: diapositivas con autoavance, gestos y teclado. */
export function HeroCarousel({ items }: { items: MediaSummary[] }) {
  const slides = items.filter((m) => m.banner || m.coverLarge).slice(0, 6);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);

  const go = useCallback((dir: number) => setIndex((i) => (i + dir + slides.length) % slides.length), [slides.length]);

  useEffect(() => {
    if (paused || slides.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      if (!document.hidden) go(1);
    }, INTERVAL);
    return () => window.clearInterval(id);
  }, [paused, go, slides.length]);

  if (!slides.length) return null;

  return (
    <section
      aria-roledescription="carrusel"
      aria-label="Series destacadas"
      className="relative isolate"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={(e) => (touchX.current = e.touches[0]?.clientX ?? null)}
      onTouchEnd={(e) => {
        const start = touchX.current;
        const end = e.changedTouches[0]?.clientX;
        if (start != null && end != null && Math.abs(end - start) > 50) go(end < start ? 1 : -1);
        touchX.current = null;
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
    >
      <div className="relative h-[78svh] max-h-[760px] min-h-[520px] overflow-hidden md:h-[min(82vh,720px)]">
        {slides.map((m, i) => {
          const active = i === index;
          return (
            <div
              key={m.id}
              role="group"
              aria-roledescription="diapositiva"
              aria-label={`${i + 1} de ${slides.length}: ${m.title}`}
              aria-hidden={!active}
              inert={!active}
              className={clsx("absolute inset-0 transition-opacity duration-700", active ? "opacity-100" : "opacity-0")}
            >
              {/* Móvil: póster vertical. Escritorio: banner panorámico. */}
              <img
                src={m.coverLarge || m.banner || ""}
                alt=""
                className="absolute inset-0 size-full object-cover object-top md:hidden"
                fetchPriority={i === 0 ? "high" : "low"}
                loading={i === 0 ? "eager" : "lazy"}
              />
              <img
                src={m.banner || m.coverLarge}
                alt=""
                className="absolute inset-0 hidden size-full object-cover md:block"
                fetchPriority={i === 0 ? "high" : "low"}
                loading={i === 0 ? "eager" : "lazy"}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/10 md:bg-gradient-to-r md:from-ink md:via-ink/75 md:to-transparent" />
              <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink to-transparent" />

              {/* Póster en escritorio grande, como "key art" */}
              {m.coverLarge && (
                <img
                  src={m.coverLarge}
                  alt=""
                  loading="lazy"
                  className="absolute right-[6%] top-1/2 hidden aspect-[2/3] h-[62%] -translate-y-[42%] rounded-xl object-cover shadow-2xl ring-1 ring-white/10 xl:block"
                />
              )}

              <div className="container-page relative flex h-full flex-col justify-end pb-16 md:justify-center md:pb-0 md:pt-16">
                <div className="mx-auto max-w-xl text-center md:mx-0 md:text-left">
                  <h2 className="font-display text-3xl font-extrabold leading-tight drop-shadow md:text-5xl">{m.title}</h2>
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-muted md:justify-start">
                    <ScoreBadge score={m.score} />
                    <span>{mediaMeta(m)}</span>
                  </div>
                  <p className="mt-1 text-sm text-muted">{m.genres.slice(0, 3).map((g) => t(GENRES_ES, g)).join(", ")}</p>
                  {m.description && (
                    <p lang={m.descriptionLang === "en" ? "en" : undefined} className="line-clamp-hero mt-4 hidden text-[15px] leading-relaxed text-fg/85 md:block">{m.description}</p>
                  )}
                  <div className="mt-6 flex items-center justify-center gap-3 md:justify-start">
                    <Link href={`/anime/${m.id}`} className="btn btn-primary min-w-48">
                      <Play className="size-5 fill-current" aria-hidden />
                      Ver ahora
                    </Link>
                    <WatchlistButton media={{ animeId: m.id, title: m.title, cover: m.cover }} />
                    <Link href={`/anime/${m.id}`} className="btn btn-ghost btn-icon hidden md:inline-flex" aria-label={`Más información sobre ${m.title}`}>
                      <Info className="size-5" aria-hidden />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {slides.length > 1 && (
        <>
          <div className="absolute inset-x-0 bottom-5 flex justify-center gap-2 md:bottom-8 md:left-auto md:right-0 md:pr-14">
            {slides.map((m, i) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Ir a la diapositiva ${i + 1}: ${m.title}`}
                aria-current={i === index}
                className="flex h-6 items-center"
              >
                <span className={clsx("block h-1.5 rounded-full transition-all", i === index ? "w-8 bg-accent-fg" : "w-3 bg-white/35 hover:bg-white/60")} />
              </button>
            ))}
          </div>
          <button type="button" onClick={() => go(-1)} aria-label="Diapositiva anterior" className="absolute left-3 top-1/2 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-ink/50 text-fg backdrop-blur hover:bg-ink/80 md:[@media(pointer:fine)]:flex">
            <ChevronLeft className="size-6" aria-hidden />
          </button>
          <button type="button" onClick={() => go(1)} aria-label="Diapositiva siguiente" className="absolute right-3 top-1/2 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-ink/50 text-fg backdrop-blur hover:bg-ink/80 md:[@media(pointer:fine)]:flex">
            <ChevronRight className="size-6" aria-hidden />
          </button>
        </>
      )}
    </section>
  );
}
