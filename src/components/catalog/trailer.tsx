"use client";

import { useState } from "react";
import { Play } from "lucide-react";

/**
 * Tráiler oficial (YouTube/Dailymotion) con carga diferida: no se descarga
 * nada de terceros hasta que el usuario pulsa (privacidad y rendimiento).
 */
export function Trailer({ site, id, title }: { site: "youtube" | "dailymotion"; id: string; title: string }) {
  const [active, setActive] = useState(false);
  const src =
    site === "youtube"
      ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&hl=es&cc_lang_pref=es`
      : `https://www.dailymotion.com/embed/video/${id}?autoplay=1`;
  const thumb = site === "youtube" ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : `https://www.dailymotion.com/thumbnail/video/${id}`;

  return (
    <div className="relative aspect-video overflow-hidden rounded-2xl bg-surface-2 ring-1 ring-line">
      {active ? (
        <iframe
          src={src}
          title={`Tráiler de ${title}`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          className="absolute inset-0 size-full"
        />
      ) : (
        <button type="button" onClick={() => setActive(true)} className="group absolute inset-0" aria-label={`Reproducir tráiler de ${title}`}>
          <img src={thumb} alt="" className="size-full object-cover opacity-70 transition group-hover:opacity-90" loading="lazy" />
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-2">
            <span className="flex size-16 items-center justify-center rounded-full bg-accent shadow-xl transition group-hover:scale-110">
              <Play className="size-7 fill-current" aria-hidden />
            </span>
            <span className="text-sm font-semibold drop-shadow">Ver tráiler</span>
          </span>
        </button>
      )}
    </div>
  );
}
