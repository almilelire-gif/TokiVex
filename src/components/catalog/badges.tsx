import { Star } from "lucide-react";
import { clsx } from "clsx";
import { formatScore } from "@/lib/i18n/format";

export function LiveBadge({ className }: { className?: string }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded bg-live px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-ink/70" aria-hidden />
      En emisión
    </span>
  );
}

export function SoonBadge({ className }: { className?: string }) {
  return (
    <span className={clsx("inline-flex rounded bg-gold px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink", className)}>
      Próximamente
    </span>
  );
}

export function ScoreBadge({ score, className }: { score: number | null; className?: string }) {
  const value = formatScore(score);
  if (!value) return null;
  return (
    <span className={clsx("inline-flex items-center gap-1 text-sm font-semibold text-fg", className)} aria-label={`Puntuación ${value} de 10`}>
      <Star className="size-4 fill-gold text-gold" aria-hidden />
      {value}
    </span>
  );
}
