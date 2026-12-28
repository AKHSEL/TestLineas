"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { BrandMark, StatusAlert } from "@/app/components/clinical-ui";

function ActivateContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [patientName, setPatientName] = useState<string | null>(null);
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [tokenLoading, setTokenLoading] = useState(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) { setTokenError("No se encontró el token de activación."); setTokenLoading(false); return; }
    fetch(`/api/patient/activate?token=${token}`)
      .then((r) => r.json())
      .then((data: { nombre?: string; apellido?: string; email?: string | null; error?: string }) => {
        if (data.error) { setTokenError(data.error); return; }
        setPatientName(`${data.nombre} ${data.apellido}`);
        if (data.email) setEmail(data.email);
      })
      .catch(() => setTokenError("No se pudo verificar el enlace."))
      .finally(() => setTokenLoading(false));
  }, [token]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password !== confirmPassword) { setError("Las contraseñas no coinciden."); return; }
    setSubmitting(true);
    setError(null);

    const response = await fetch("/api/patient/activate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, email, password }),
    });
    const data = await response.json().catch(() => null) as { ok?: boolean; error?: string } | null;

    if (!response.ok || !data?.ok) {
      setError(data?.error ?? "No se pudo activar la cuenta.");
      setSubmitting(false);
      return;
    }

    // Sign in with the new credentials
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signInWithPassword({ email, password });
    }
    router.push("/patient/dashboard");
  }

  if (tokenLoading) return (
    <main className="flex min-h-screen items-center justify-center bg-surface p-6">
      <div className="h-8 w-48 animate-pulse rounded bg-surface-container-low" />
    </main>
  );

  if (tokenError) return (
    <main className="flex min-h-screen items-center justify-center bg-surface p-6">
      <section className="clinical-card w-full max-w-md space-y-4 p-6 sm:p-8">
        <div className="flex justify-center"><BrandMark /></div>
        <StatusAlert>{tokenError}</StatusAlert>
        <p className="text-sm text-on-surface-variant">Si necesitas un nuevo enlace, consulta con tu profesional responsable.</p>
      </section>
    </main>
  );

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-5 py-10 sm:px-8">
      <div className="w-full max-w-md">
        <div className="mb-8"><BrandMark /></div>
        <form onSubmit={submit} className="clinical-card space-y-6 p-6 sm:p-8" aria-describedby={error ? "activate-error" : undefined}>
          <div>
            <p className="eyebrow">Activación de cuenta</p>
            <h1 className="mt-2 text-2xl font-bold">Hola, {patientName}</h1>
            <p className="mt-2 text-sm text-on-surface-variant">Crea las credenciales para acceder a tu portal. Solo tú tendrás acceso.</p>
          </div>
          {error && <StatusAlert id="activate-error">{error}</StatusAlert>}
          <div>
            <label htmlFor="email" className="clinical-label">Tu correo electrónico</label>
            <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="clinical-input" />
          </div>
          <div>
            <label htmlFor="password" className="clinical-label">Contraseña (mínimo 8 caracteres)</label>
            <div className="relative">
              <input id="password" type={showPassword ? "text" : "password"} autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="clinical-input pr-20" />
              <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute inset-y-0 right-1 my-1 min-w-16 rounded px-2 text-xs font-bold text-primary hover:bg-primary-container" aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}>{showPassword ? "Ocultar" : "Mostrar"}</button>
            </div>
          </div>
          <div>
            <label htmlFor="confirm-password" className="clinical-label">Confirmar contraseña</label>
            <input id="confirm-password" type={showPassword ? "text" : "password"} autoComplete="new-password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={`clinical-input ${confirmPassword && confirmPassword !== password ? "border-error ring-1 ring-error/40" : ""}`} aria-invalid={confirmPassword ? confirmPassword !== password : undefined} aria-describedby={confirmPassword && confirmPassword !== password ? "confirm-mismatch" : undefined} />
            {confirmPassword && confirmPassword !== password && <p id="confirm-mismatch" className="mt-1.5 text-xs font-medium text-error">Las contraseñas no coinciden.</p>}
          </div>
          <button disabled={submitting} className="button-primary w-full">{submitting ? "Activando…" : "Activar mi cuenta"}</button>
        </form>
      </div>
    </main>
  );
}

export default function PatientActivatePage() {
  return <Suspense fallback={<main className="min-h-screen bg-surface" />}><ActivateContent /></Suspense>;
}
