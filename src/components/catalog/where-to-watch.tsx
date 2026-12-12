import { ExternalLink } from "lucide-react";
import type { ExternalLink as Link } from "@/lib/catalog/types";

/**
 * "Dónde verlo legalmente": plataformas oficiales según AniList.
 * La disponibilidad real depende de cada región; se avisa al usuario.
 */
export function WhereToWatch({ links }: { links: Link[] }) {
  if (!links.length) return null;
  return (
    <section aria-labelledby="donde-verlo" className="rounded-2xl border border-line bg-surface p-5">
      <h2 id="donde-verlo" className="text-base font-bold">Dónde verlo legalmente</h2>
      <p className="mt-1 text-xs text-subtle">Plataformas oficiales según AniList. El catálogo puede variar en España.</p>
      <ul className="mt-4 flex flex-wrap gap-2">
        {links.map((l) => (
          <li key={l.url}>
            <a
              href={l.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 text-sm font-semibold hover:border-subtle"
            >
              {l.icon ? (
                <span className="flex size-6 items-center justify-center rounded" style={{ backgroundColor: l.color ?? "transparent" }}>
                  <img src={l.icon} alt="" className="size-4" loading="lazy" />
                </span>
              ) : null}
              {l.site}
              {l.language && <span className="text-xs font-normal text-subtle">({l.language})</span>}
              <ExternalLink className="size-3.5 text-subtle" aria-hidden />
              <span className="sr-only">(se abre en una pestaña nueva)</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
