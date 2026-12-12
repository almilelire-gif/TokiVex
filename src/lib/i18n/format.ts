import { siteConfig } from "@/lib/config";

const TZ = siteConfig.timeZone;
const LOCALE = siteConfig.locale;

/** "lunes, 14 de diciembre" en hora peninsular. */
export function formatLongDate(date: Date | number): string {
  return new Intl.DateTimeFormat(LOCALE, { weekday: "long", day: "numeric", month: "long", timeZone: TZ }).format(date);
}

/** "18:30" en hora peninsular (Europe/Madrid, con horario de verano automático). */
export function formatTime(date: Date | number): string {
  return new Intl.DateTimeFormat(LOCALE, { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: TZ }).format(date);
}

/** Clave estable AAAA-MM-DD del día en Madrid (para agrupar el calendario). */
export function madridDayKey(date: Date | number): string {
  const parts = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: TZ }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Diferencia en minutos entre UTC y Madrid para un instante dado (60 o 120). */
export function madridOffsetMinutes(date: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return Math.round((asUtc - date.getTime()) / 60000);
}

/** Inicio (00:00 en Madrid) del día que contiene `date`, como timestamp UTC. */
export function startOfMadridDay(date: Date): number {
  const key = madridDayKey(date);
  const [y, m, d] = key.split("-").map(Number) as [number, number, number];
  const utcMidnight = Date.UTC(y, m - 1, d);
  // Ajuste con el desfase de ese día (cubre los cambios de hora).
  const offset = madridOffsetMinutes(new Date(utcMidnight));
  return utcMidnight - offset * 60000;
}

/** "en 3 h", "en 2 días"… */
export function formatRelative(target: Date | number, now: Date | number = Date.now()): string {
  const diffSec = Math.round((Number(target) - Number(now)) / 1000);
  const rtf = new Intl.RelativeTimeFormat(LOCALE, { numeric: "auto" });
  const abs = Math.abs(diffSec);
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), "hour");
  return rtf.format(Math.round(diffSec / 86400), "day");
}

/** 1425 s → "23:45"; 4000 s → "1:06:40". */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

export function formatScore(score: number | null | undefined): string | null {
  if (!score) return null;
  return (score / 10).toLocaleString(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function formatNumber(n: number): string {
  return n.toLocaleString(LOCALE);
}
