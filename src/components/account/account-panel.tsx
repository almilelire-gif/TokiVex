"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, LogOut, Smartphone, Trash2 } from "lucide-react";
import { useUserData } from "@/components/providers/user-data-provider";
import { authErrorMessage } from "@/lib/data/auth";
import { DEFAULT_PREFERENCES, type UserPreferences } from "@/lib/data/types";
import { AUDIO_LANGS_ES, SUBTITLE_LANGS_ES } from "@/lib/i18n/es";
import { initials } from "./account-button";
import { InstallAppButton } from "./install-app-button";

function SignInForm() {
  const { auth } = useUserData();
  const [mode, setMode] = useState<"login" | "register" | "reset">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "error" | "ok"; text: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      if (mode === "login") await auth.signInWithEmail(email, password);
      else if (mode === "register") await auth.signUpWithEmail(name.trim(), email, password);
      else {
        await auth.sendPasswordReset(email);
        setMessage({ kind: "ok", text: "Te hemos enviado un correo para restablecer la contraseña." });
      }
    } catch (err) {
      setMessage({ kind: "error", text: authErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setMessage(null);
    try {
      await auth.signInWithGoogle();
    } catch (err) {
      setMessage({ kind: "error", text: authErrorMessage(err) });
    }
  };

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-line bg-surface p-6 md:p-8">
      <h2 className="text-xl font-bold">
        {mode === "login" ? "Inicia sesión" : mode === "register" ? "Crea tu cuenta" : "Recuperar contraseña"}
      </h2>
      <p className="mt-1 text-sm text-muted">Sincroniza tu lista y tu progreso entre el móvil y el ordenador.</p>

      {mode !== "reset" && (
        <>
          <button type="button" onClick={google} className="btn mt-6 w-full border border-line bg-white normal-case text-ink hover:bg-white/90">
            <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
              <path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z" />
              <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z" />
              <path fill="#FBBC05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7H2.1a11 11 0 0 0 0 9.9l3.7-2.7z" />
              <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7l3.7 2.9C6.7 7.3 9.1 5.4 12 5.4z" />
            </svg>
            Continuar con Google
          </button>
          <div className="my-5 flex items-center gap-3 text-xs text-subtle"><span className="h-px flex-1 bg-line" />o con tu correo<span className="h-px flex-1 bg-line" /></div>
        </>
      )}

      <form onSubmit={submit} className="space-y-3" noValidate={false}>
        {mode === "register" && (
          <div>
            <label htmlFor="name" className="mb-1 block text-sm font-medium">Nombre</label>
            <input id="name" className="field" required autoComplete="nickname" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
          </div>
        )}
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium">Correo electrónico</label>
          <input id="email" type="email" className="field" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        {mode !== "reset" && (
          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium">Contraseña</label>
            <input
              id="password"
              type="password"
              className="field"
              required
              minLength={6}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        )}
        {message && (
          <p role={message.kind === "error" ? "alert" : "status"} className={message.kind === "error" ? "text-sm text-live" : "text-sm text-accent-fg"}>
            {message.text}
          </p>
        )}
        <button type="submit" className="btn btn-primary w-full" disabled={busy}>
          {busy && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
          {mode === "login" ? "Entrar" : mode === "register" ? "Crear cuenta" : "Enviar enlace"}
        </button>
      </form>

      <div className="mt-5 flex flex-col gap-2 text-sm text-muted">
        {mode === "login" ? (
          <>
            <button type="button" className="text-left hover:text-fg" onClick={() => setMode("reset")}>¿Has olvidado la contraseña?</button>
            <p>¿No tienes cuenta? <button type="button" className="font-semibold text-accent-fg hover:underline" onClick={() => setMode("register")}>Regístrate gratis</button></p>
          </>
        ) : (
          <button type="button" className="text-left font-semibold text-accent-fg hover:underline" onClick={() => setMode("login")}>Volver a iniciar sesión</button>
        )}
      </div>
    </div>
  );
}

function Preferences() {
  const { repo, ready, revision } = useUserData();
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (ready) repo.getPreferences().then(setPrefs).catch(() => {});
  }, [repo, ready, revision]);

  const update = async (patch: Partial<UserPreferences>) => {
    setPrefs((p) => ({ ...p, ...patch }));
    await repo.savePreferences(patch);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1500);
  };

  return (
    <section aria-labelledby="prefs" className="rounded-2xl border border-line bg-surface p-6">
      <div className="flex items-center justify-between">
        <h2 id="prefs" className="text-lg font-bold">Preferencias de reproducción</h2>
        <span role="status" className="text-xs text-accent-fg">{saved ? "Guardado" : ""}</span>
      </div>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="subs" className="mb-1 block text-sm font-medium">Subtítulos preferidos</label>
          <select id="subs" className="field" value={prefs.subtitleLanguage} onChange={(e) => update({ subtitleLanguage: e.target.value as UserPreferences["subtitleLanguage"] })}>
            {Object.entries(SUBTITLE_LANGS_ES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="audio" className="mb-1 block text-sm font-medium">Audio preferido</label>
          <select id="audio" className="field" value={prefs.audioLanguage} onChange={(e) => update({ audioLanguage: e.target.value as UserPreferences["audioLanguage"] })}>
            {Object.entries(AUDIO_LANGS_ES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
      </div>
      <div className="mt-5 divide-y divide-line">
        {(
          [
            ["autoplayNext", "Reproducir el siguiente episodio automáticamente"],
            ["autoSkipIntro", "Saltar el opening automáticamente (si se conoce)"],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="flex min-h-14 cursor-pointer items-center justify-between gap-4 py-2">
            <span className="text-sm">{label}</span>
            <input
              type="checkbox"
              role="switch"
              checked={prefs[key]}
              onChange={(e) => update({ [key]: e.target.checked })}
              className="peer sr-only"
            />
            <span className="relative h-7 w-12 shrink-0 rounded-full bg-surface-3 transition peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-accent-fg after:absolute after:left-1 after:top-1 after:size-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" aria-hidden />
          </label>
        ))}
      </div>
    </section>
  );
}

export function AccountPanel() {
  const { user, auth, repo, ready, notifyChange } = useUserData();
  const [confirmClear, setConfirmClear] = useState(false);

  if (!ready) {
    return <div className="skeleton mx-auto h-96 max-w-md" aria-label="Cargando cuenta" />;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <div className="space-y-6">
        {user.isLocal ? (
          auth.supportsAccounts ? (
            <SignInForm />
          ) : (
            <section className="rounded-2xl border border-line bg-surface p-6">
              <h2 className="text-lg font-bold">Perfil local</h2>
              <p className="mt-2 text-sm text-muted">
                Tu lista y tu progreso se guardan solo en este dispositivo. Las cuentas se activan cuando la instalación
                tiene Firebase configurado (ver README).
              </p>
            </section>
          )
        ) : (
          <section className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-6">
            {user.photoURL ? (
              <img src={user.photoURL} alt="" className="size-16 rounded-full" referrerPolicy="no-referrer" />
            ) : (
              <span className="flex size-16 items-center justify-center rounded-full bg-accent text-xl font-bold text-white">{initials(user.displayName)}</span>
            )}
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-lg font-bold">{user.displayName}</h2>
              <p className="truncate text-sm text-muted">{user.email}</p>
              <p className="mt-1 text-xs text-accent-fg">Sincronizado en todos tus dispositivos</p>
            </div>
            <button type="button" onClick={() => auth.signOut()} className="btn btn-ghost btn-icon" aria-label="Cerrar sesión" title="Cerrar sesión">
              <LogOut className="size-5" aria-hidden />
            </button>
          </section>
        )}

        <section className="rounded-2xl border border-line bg-surface p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold"><Smartphone className="size-5" aria-hidden /> Instala TokiVex</h2>
          <p className="mt-2 text-sm text-muted">
            Añádela a tu pantalla de inicio para abrirla a pantalla completa, como una app. En iPhone: botón Compartir →
            «Añadir a pantalla de inicio».
          </p>
          <InstallAppButton />
        </section>
      </div>

      <div className="space-y-6">
        <Preferences />
        <section className="rounded-2xl border border-line bg-surface p-6">
          <h2 className="text-lg font-bold">Historial</h2>
          <p className="mt-2 text-sm text-muted">Borra el progreso de todos los episodios. Tu lista de series no se modifica.</p>
          {confirmClear ? (
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn bg-live text-ink hover:bg-live/90"
                onClick={async () => {
                  await repo.clearHistory();
                  setConfirmClear(false);
                  notifyChange();
                }}
              >
                Sí, borrar historial
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setConfirmClear(false)}>Cancelar</button>
            </div>
          ) : (
            <button type="button" className="btn btn-ghost mt-4 border border-line" onClick={() => setConfirmClear(true)}>
              <Trash2 className="size-4" aria-hidden /> Borrar historial
            </button>
          )}
        </section>
      </div>
    </div>
  );
}
