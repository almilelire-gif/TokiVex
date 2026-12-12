import Link from "next/link";
import { Logo } from "./logo";

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-16 hidden border-t border-line bg-surface/60 md:block">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-sm text-sm text-muted">
            Descubre anime, organiza tu lista y retoma cada episodio donde lo dejaste, en el móvil o en el ordenador.
          </p>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-subtle">Navegación</h2>
          <ul className="space-y-2 text-sm text-muted">
            <li><Link className="hover:text-fg" href="/explorar">Explorar catálogo</Link></li>
            <li><Link className="hover:text-fg" href="/calendario">Calendario de emisiones</Link></li>
            <li><Link className="hover:text-fg" href="/mis-listas">Mis listas</Link></li>
            <li><Link className="hover:text-fg" href="/cuenta">Cuenta y preferencias</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-subtle">Información</h2>
          <ul className="space-y-2 text-sm text-muted">
            <li><Link className="hover:text-fg" href="/legal">Aviso legal y créditos</Link></li>
            <li>
              Datos de series:{" "}
              <a className="underline hover:text-fg" href="https://anilist.co" target="_blank" rel="noreferrer">AniList</a>
            </li>
            <li>Horarios en hora peninsular (Madrid)</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line py-5 text-center text-xs text-subtle">
        © {year} TokiVex. Basado en el proyecto de código abierto Kitsune (licencia MIT).
      </div>
    </footer>
  );
}
