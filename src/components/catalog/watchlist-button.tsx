"use client";

import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { clsx } from "clsx";
import { useUserData } from "@/components/providers/user-data-provider";
import type { MediaRef } from "@/lib/data/types";

/** Añadir/quitar de "Mis listas". Funciona con perfil local o con cuenta. */
export function WatchlistButton({ media, variant = "icon", className }: { media: MediaRef; variant?: "icon" | "full"; className?: string }) {
  const { repo, revision, notifyChange, ready } = useUserData();
  const [saved, setSaved] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    repo.getWatchlistItem(media.animeId).then((it) => alive && setSaved(Boolean(it))).catch(() => alive && setSaved(false));
    return () => {
      alive = false;
    };
  }, [repo, media.animeId, revision, ready]);

  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    const next = !saved;
    setSaved(next); // optimista
    try {
      if (next) await repo.upsertWatchlistItem({ ...media, status: "planned" });
      else await repo.removeWatchlistItem(media.animeId);
      notifyChange();
    } catch (err) {
      console.error(err);
      setSaved(!next);
    } finally {
      setBusy(false);
    }
  };

  const Icon = saved ? BookmarkCheck : Bookmark;
  const label = saved ? "Quitar de Mis listas" : "Añadir a Mis listas";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={Boolean(saved)}
      aria-label={variant === "icon" ? label : undefined}
      title={label}
      disabled={saved === null}
      className={clsx(
        "btn btn-outline",
        variant === "icon" && "btn-icon",
        saved && "border-fg bg-fg/10 text-fg",
        className,
      )}
    >
      <Icon className={clsx("size-5", saved && "fill-current")} aria-hidden />
      {variant === "full" && <span>{saved ? "En Mis listas" : "Añadir a Mis listas"}</span>}
      <span className="sr-only" aria-live="polite">{saved === null ? "" : saved ? "Guardado en Mis listas" : ""}</span>
    </button>
  );
}
