import type { Metadata } from "next";
import { PageShell } from "@/components/ui/page-shell";
import { AccountPanel } from "@/components/account/account-panel";

export const metadata: Metadata = { title: "Cuenta", robots: { index: false } };

export default function AccountPage() {
  return (
    <PageShell title="Cuenta" description="Inicia sesión, ajusta la reproducción e instala TokiVex en tu dispositivo.">
      <AccountPanel />
    </PageShell>
  );
}
