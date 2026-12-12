"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="es-ES">
      <body style={{ background: "#0b0d12", color: "#f2f4f8", fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0 }}>
        <div style={{ textAlign: "center", padding: 24 }}>
          <h1>TokiVex no ha podido cargarse</h1>
          <p style={{ color: "#aab3c5" }}>Recarga la página o vuelve a intentarlo en unos minutos.</p>
          <button onClick={reset} style={{ marginTop: 16, padding: "12px 20px", background: "#2f62e8", color: "#fff", border: 0, borderRadius: 8, fontWeight: 700 }}>
            Reintentar
          </button>
        </div>
      </body>
    </html>
  );
}
