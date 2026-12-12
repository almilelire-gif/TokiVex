"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { useUserData } from "@/components/providers/user-data-provider";
import type { SerializableAvailability } from "./episode-list";

/** Botón principal de la ficha: "Empezar a ver E1" o "Continuar E{n}". */
export function ResumeButton({ animeId, released, availability }: { animeId: number; released: number; availability: SerializableAvailability }) {
  const { repo, ready, revision } = useUserData();
  const [target, setTarget] = useState<{ ep: number; resume: boolean } | null>(null);

  const firstAvailable =
    availability.kind === "all" ? (released > 0 ? 1 : null) : availability.kind === "list" ? (availability.episodes[0] ?? null) : null;

  useEffect(() => {
    if (!ready) return;
    repo
      .listAnimeProgress(animeId)
      .then((list) => {
        const last = [...list].sort((a, b) => b.updatedAt - a.updatedAt)[0];
        if (!last) return setTarget(null);
        const ep = last.completed ? last.episode + 1 : last.episode;
        setTarget(ep <= released ? { ep, resume: true } : null);
      })
      .catch(() => {});
  }, [repo, ready, revision, animeId, released]);

  if (!firstAvailable) {
    return (
      <a href="#donde-verlo" className="btn btn-ghost border border-line">
        No disponible en TokiVex
      </a>
    );
  }
  const ep = target?.ep ?? firstAvailable;
  return (
    <Link href={`/ver/${animeId}/${ep}`} className="btn btn-primary min-w-52">
      <Play className="size-5 fill-current" aria-hidden />
      {target?.resume ? `Continuar E${ep}` : `Empezar a ver E${ep}`}
    </Link>
  );
}
