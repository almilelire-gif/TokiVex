import Link from "next/link";
import { clsx } from "clsx";

/** Logotipo: icono de TokiVex + wordmark. */
export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <Link href="/" aria-label="TokiVex, ir al inicio" className={clsx("flex shrink-0 items-center gap-2.5", className)}>
      <img src="/brand/logo-mark.png" alt="" width={36} height={36} className="size-9 rounded-[9px]" />
      {!compact && (
        <span className="font-display text-[1.375rem] font-extrabold tracking-tight text-fg">
          Toki<span className="text-accent-fg">Vex</span>
        </span>
      )}
    </Link>
  );
}
