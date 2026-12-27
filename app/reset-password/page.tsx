"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { BrandMark, StatusAlert } from "@/app/components/clinical-ui";

type PageState = "loading" | "invalid" | "form" | "success";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [state, setState] = useState<PageState>("loading");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) { setState("invalid"); return; }
    supabase.auth.getSession().then(({ data: { session } }) => {
      setState(session ? "form" : "invalid");
    });
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    if (newPassword.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    setSubmitting(true);
    setError(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) { setError("Servicio no disponible."); setSubmitting(false); return; }
    const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
    if (updateError) {
      setError("No se pudo actualizar la contraseña. El enlace puede haber expirado.");
      setSubmitting(false);
      return;
    }
    setState("success");
    setTimeout(() => router.replace("/doctor/dashboard"), 2500);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-5 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center"><BrandMark compact /></div>

        {state === "loading" && (
          <div className="clinical-card p-8 text-center">
            <p className="text-sm text-on-surface-variant">Verificando enlace…</p>
          </div>
        )}

        {state === "invalid" && (
          <div className="clinical-card space-y-5 p-6 sm:p-8 text-center">
            <div>
              <p className="eyebrow text-error">Enlace inválido</p>
              <h1 className="mt-2 text-2xl font-semibold">Este enlace no es válido</h1>
              <p className="mt-2 text-sm text-on-surface-variant">El enlace de restablecimiento expiró o ya fue usado. Solicita uno nuevo desde el inicio de sesión.</p>
            </div>
            <Link href="/doctor" className="button-primary inline-flex">
              Volver al inicio de sesión
            </Link>
          </div>
        )}

        {state === "form" && (
          <form onSubmit={submit} className="clinical-card space-y-6 p-6 sm:p-8">
            <div>
              <p className="eyebrow">Nueva contraseña</p>
              <h1 className="mt-2 text-2xl font-semibold">Restablece tu contraseña</h1>
              <p className="mt-2 text-sm text-on-surface-variant">Elige una contraseña segura para tu cuenta.</p>
            </div>
            {error && <StatusAlert>{error}</StatusAlert>}
            <div>
              <label htmlFor="new-password" className="clinical-label">Nueva contraseña</label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="clinical-input pr-20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-1 my-1 min-w-16 rounded px-2 text-xs font-bold text-primary hover:bg-primary-container"
                >
                  {showPassword ? "Ocultar" : "Mostrar"}
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="confirm-password" className="clinical-label">Confirmar contraseña</label>
              <input
                id="confirm-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="clinical-input"
              />
            </div>
            <button disabled={submitting} className="button-primary w-full">
              {submitting ? "Guardando…" : "Guardar contraseña"}
            </button>
          </form>
        )}

        {state === "success" && (
          <div className="clinical-card space-y-4 p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-success/20 bg-success-container text-xl font-extrabold text-success" aria-hidden="true">✓</div>
            <div>
              <p className="eyebrow !text-success">Contraseña actualizada</p>
              <h1 className="mt-1 text-xl font-semibold">¡Listo!</h1>
              <p className="mt-2 text-sm text-on-surface-variant">Tu contraseña fue actualizada correctamente. Redirigiendo al panel…</p>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
