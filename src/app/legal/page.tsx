import type { Metadata } from "next";
import { PageShell } from "@/components/ui/page-shell";

export const metadata: Metadata = { title: "Aviso legal y créditos", alternates: { canonical: "/legal" } };

export default function LegalPage() {
  return (
    <PageShell title="Aviso legal y créditos">
      <div className="max-w-3xl space-y-8 text-[15px] leading-relaxed text-fg/85">
        <section>
          <h2 className="mb-2 text-lg font-bold text-fg">Contenido de vídeo</h2>
          <p>
            TokiVex solo reproduce vídeo procedente de fuentes sobre las que su operador dispone de los derechos necesarios
            (catálogo propio o licenciado). TokiVex no aloja, enlaza ni extrae contenido de webs de terceros sin licencia.
            Cuando una serie no está disponible, se muestran las plataformas oficiales donde puede verse legalmente.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-lg font-bold text-fg">Datos del catálogo</h2>
          <p>
            La información de series (títulos, portadas, géneros, horarios) procede de la API pública de{" "}
            <a className="text-accent-fg underline" href="https://anilist.co" target="_blank" rel="noreferrer">AniList</a>. Las
            imágenes y marcas pertenecen a sus respectivos titulares.
          </p>
          <p className="mt-2">
            Las sinopsis en español proceden, cuando están disponibles, de{" "}
            <a className="text-accent-fg underline" href="https://www.themoviedb.org" target="_blank" rel="noreferrer">TMDB</a>.
            Este producto usa la API de TMDB, pero no está avalado ni certificado por TMDB.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-lg font-bold text-fg">Vídeo de demostración</h2>
          <p>
            En modo demostración se usa «Big Buck Bunny», © Blender Foundation (peach.blender.org), con licencia Creative
            Commons Atribución 3.0.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-lg font-bold text-fg">Software de código abierto</h2>
          <p>
            TokiVex parte del proyecto Kitsune (© 2026 Dovakiin0, licencia MIT). Usa también Next.js, React, ArtPlayer, hls.js,
            Firebase y Lucide, cada uno con su propia licencia.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-lg font-bold text-fg">Privacidad</h2>
          <p>
            Sin cuenta, tu lista y tu progreso se guardan solo en tu navegador. Con cuenta, se guardan en Firebase (Google
            Cloud) asociados a tu identificador de usuario y solo tú puedes leerlos. Los tráileres de YouTube se cargan en modo
            de privacidad mejorada y únicamente cuando pulsas reproducir.
          </p>
        </section>
      </div>
    </PageShell>
  );
}
