"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { clsx } from "clsx";

/**
 * Añade flechas de desplazamiento (solo con puntero fino, p. ej. ratón) a un
 * carrusel `.rail`. En táctil se usa el scroll nativo con snap.
 */
export function RailScroller({ children, label }: { children: React.ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const rail = () => ref.current?.querySelector<HTMLElement>(".rail") ?? null;

  const update = useCallback(() => {
    const el = ref.current?.querySelector<HTMLElement>(".rail");
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    const el = rail();
    if (!el) return;
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [update]);

  const scroll = (dir: 1 | -1) => {
    const el = rail();
    el?.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: "smooth" });
  };

  const arrow = "absolute top-[38%] z-10 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-ink/85 text-fg shadow-lg ring-1 ring-line backdrop-blur transition hover:bg-surface-3 disabled:pointer-events-none disabled:opacity-0 md:[@media(pointer:fine)]:flex";

  return (
    <div ref={ref} className="relative">
      <button type="button" className={clsx(arrow, "-left-5")} onClick={() => scroll(-1)} disabled={edges.start} aria-label={`Anterior: ${label}`}>
        <ChevronLeft className="size-6" aria-hidden />
      </button>
      {children}
      <button type="button" className={clsx(arrow, "-right-5")} onClick={() => scroll(1)} disabled={edges.end} aria-label={`Siguiente: ${label}`}>
        <ChevronRight className="size-6" aria-hidden />
      </button>
    </div>
  );
}
