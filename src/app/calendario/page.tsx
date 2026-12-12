import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getSchedule } from "@/lib/catalog";
import { FORMATS_ES, t } from "@/lib/i18n/es";
import { madridDayKey, startOfMadridDay, formatTime } from "@/lib/i18n/format";
import { PageShell } from "@/components/ui/page-shell";
import { CatalogUnavailable } from "@/components/ui/catalog-unavailable";

export const metadata: Metadata = {
  title: "Calendario de emisiones",
  description: "Horario semanal de estrenos de anime en hora peninsular española.",
  alternates: { canonical: "/calendario" },
};

const DAY = 86_400_000;
const nowMs = () => Date.now();

/** Lunes 00:00 (Madrid) de la semana `offset` respecto a la actual. */
function weekDays(offset: number) {
  const now = new Date();
  const weekday = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "Europe/Madrid" }).format(now);
  const idx = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(weekday);
  const today = startOfMadridDay(now);
  // Se suma medio día antes de normalizar para no tropezar con los cambios de hora.
  return Array.from({ length: 7 }, (_, i) => startOfMadridDay(new Date(today + (i - idx + offset * 7) * DAY + DAY / 2)));
}

export default async function CalendarPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await connection();
  const sp = await searchParams;
  const offset = Math.max(-4, Math.min(4, Number(sp.semana) || 0));
  const days = weekDays(offset);
  const todayKey = madridDayKey(new Date());
  const keys = days.map((d) => madridDayKey(d));
  const selectedKey = sp.dia && keys.includes(sp.dia) ? sp.dia : keys.includes(todayKey) ? todayKey : keys[0]!;

  const start = days[0]!;
  const end = startOfMadridDay(new Date(days[6]! + DAY + DAY / 2));
  const entries = await getSchedule(Math.floor(start / 1000) - 1, Math.floor(end / 1000)).catch(() => null);

  const dayLabel = (d: number, style: "short" | "long") =>
    new Intl.DateTimeFormat("es-ES", { weekday: style, timeZone: "Europe/Madrid" }).format(d);
  const dayNum = (d: number) => new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", timeZone: "Europe/Madrid" }).format(d);

  const selected = (entries ?? []).filter((e) => madridDayKey(e.airingAt * 1000) === selectedKey);
  const now = nowMs();

  return (
    <PageShell
      title="Calendario de emisiones"
      description="Horarios en hora peninsular española (Madrid). Los estrenos en Japón pueden llegar con retraso a las plataformas."
      actions={
        <div className="flex items-center gap-2">
          <Link href={`/calendario?semana=${offset - 1}`} className="btn btn-ghost btn-icon border border-line" aria-label="Semana anterior"><ChevronLeft className="size-5" aria-hidden /></Link>
          <Link href="/calendario" className="btn btn-ghost border border-line">Esta semana</Link>
          <Link href={`/calendario?semana=${offset + 1}`} className="btn btn-ghost btn-icon border border-line" aria-label="Semana siguiente"><ChevronRight className="size-5" aria-hidden /></Link>
        </div>
      }
    >
      <nav aria-label="Días de la semana">
        <ul className="grid grid-cols-7 gap-1.5 md:gap-3">
          {days.map((d, i) => {
            const key = keys[i]!;
            const active = key === selectedKey;
            const count = (entries ?? []).filter((e) => madridDayKey(e.airingAt * 1000) === key).length;
            return (
              <li key={key}>
                <Link
                  href={`/calendario?semana=${offset}&dia=${key}`}
                  aria-current={active ? "date" : undefined}
                  className={`flex min-h-16 flex-col items-center justify-center rounded-xl border px-1 py-2 text-center transition ${active ? "border-accent-fg bg-accent text-white" : "border-line bg-surface hover:border-subtle"}`}
                >
                  <span className="text-[11px] font-bold uppercase md:hidden">{dayLabel(d, "short").replace(".", "")}</span>
                  <span className="hidden text-sm font-bold capitalize md:block">{dayLabel(d, "long")}</span>
                  <span className={`text-xs ${active ? "text-white/85" : "text-subtle"}`}>{dayNum(d)}</span>
                  {key === todayKey && <span className="mt-0.5 text-[10px] font-semibold uppercase">Hoy</span>}
                  <span className="sr-only">{count} emisiones</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {!entries ? (
        <CatalogUnavailable retryHref="/calendario" />
      ) : selected.length === 0 ? (
        <p className="my-16 text-center text-muted">No hay emisiones programadas este día.</p>
      ) : (
        <ol className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {selected.map((e) => {
            const aired = e.airingAt * 1000 <= now;
            return (
              <li key={`${e.media.id}-${e.episode}`}>
                <Link href={`/anime/${e.media.id}`} className="group flex gap-3 rounded-xl border border-line bg-surface p-2.5 hover:border-subtle">
                  <img src={e.media.cover} alt="" loading="lazy" className="h-24 w-16 shrink-0 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1 py-1">
                    <p className="flex items-center gap-2 text-sm">
                      <time dateTime={new Date(e.airingAt * 1000).toISOString()} className="font-bold text-accent-fg">{formatTime(e.airingAt * 1000)}</time>
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${aired ? "bg-surface-3 text-muted" : "bg-live text-ink"}`}>
                        {aired ? "Emitido" : "Próximo"}
                      </span>
                    </p>
                    <h2 className="mt-1 line-clamp-2 font-sans text-sm font-semibold group-hover:text-accent-fg">{e.media.title}</h2>
                    <p className="mt-0.5 text-xs text-subtle">Episodio {e.episode}{e.media.episodes ? ` de ${e.media.episodes}` : ""} · {t(FORMATS_ES, e.media.format)}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </PageShell>
  );
}
