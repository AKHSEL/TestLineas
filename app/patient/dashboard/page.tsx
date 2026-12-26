"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { BrandMark, StatusAlert } from "@/app/components/clinical-ui";

type PatientInfo = { id: string; nombre: string; apellido: string; email: string | null };
type Evaluation = {
  id: string;
  result: { copingStyle?: { style?: string }; negativeTrio?: { levelLabel?: string } } | null;
  total_execution_seconds: number;
  created_at: string;
};
type PendingLink = { id: string; token: string; expires_at: string };

function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m ? `${m} min ${s} s` : `${s} s`;
}

function timeUntil(isoDate: string) {
  const diff = new Date(isoDate).getTime() - Date.now();
  if (diff <= 0) return "expirado";
  const hours = Math.floor(diff / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  if (hours >= 24) return `${Math.floor(hours / 24)} días`;
  if (hours > 0) return `${hours} h ${minutes} min`;
  return `${minutes} min`;
}

export default function PatientDashboard() {
  const router = useRouter();
  const [patient, setPatient] = useState<PatientInfo | null>(null);
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [pendingLinks, setPendingLinks] = useState<PendingLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [meRes, evalsRes, linksRes] = await Promise.all([
        fetch("/api/patient/me"),
        fetch("/api/patient/evaluations"),
        fetch("/api/patient/links"),
      ]);
      if (meRes.status === 401) { router.replace("/patient?reason=session_expired"); return; }
      if (!meRes.ok) throw new Error("No se pudo cargar tu perfil.");
      const [me, evals, links] = await Promise.all([
        meRes.json() as Promise<PatientInfo>,
        evalsRes.ok ? (evalsRes.json() as Promise<Evaluation[]>) : Promise.resolve([]),
        linksRes.ok ? (linksRes.json() as Promise<PendingLink[]>) : Promise.resolve([]),
      ]);
      setPatient(me);
      setEvaluations(evals);
      setPendingLinks(links);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al cargar.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => { void load(); }, [load]);

  async function logout() {
    const supabase = createSupabaseBrowserClient();
    if (supabase) await supabase.auth.signOut();
    router.push("/patient");
  }

  if (loading) return (
    <div className="min-h-screen bg-surface">
      <header className="border-b border-outline-variant/45 bg-white py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 sm:px-8">
          <div className="h-14 w-40 animate-pulse rounded bg-surface-container-low" />
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-4 p-5 sm:p-8">
        <div className="h-8 w-56 animate-pulse rounded bg-surface-container-low" />
        <div className="h-32 animate-pulse rounded-lg bg-surface-container-low" />
      </main>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface">
      <header className="border-b border-outline-variant/45 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <BrandMark compact />
          <button onClick={logout} className="button-quiet text-sm">Cerrar sesión</button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-7 px-5 py-8 sm:px-8 sm:py-10">
        {error && <StatusAlert>{error} <button type="button" onClick={load} className="ml-1 font-bold underline">Reintentar</button></StatusAlert>}

        <header>
          <p className="eyebrow">Mi portal</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Hola, {patient?.nombre}
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            {evaluations.length} {evaluations.length === 1 ? "evaluación registrada" : "evaluaciones registradas"}
          </p>
        </header>

        {pendingLinks.length > 0 && (
          <section className="clinical-card border-primary/25 bg-primary-container/30 overflow-hidden" aria-labelledby="pending-title">
            <div className="border-b border-primary/15 px-5 py-4 sm:px-6">
              <p className="eyebrow">Acción requerida</p>
              <h2 id="pending-title" className="mt-1 text-lg font-bold">
                {pendingLinks.length === 1 ? "Tienes una evaluación pendiente" : `Tienes ${pendingLinks.length} evaluaciones pendientes`}
              </h2>
            </div>
            <div className="divide-y divide-primary/10">
              {pendingLinks.map((link) => (
                <div key={link.id} className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
                  <p className="text-sm text-on-surface-variant">Vence en <span className="font-semibold text-on-surface">{timeUntil(link.expires_at)}</span></p>
                  <Link href={`/?token=${link.token}`} className="button-primary shrink-0">Comenzar</Link>
                </div>
              ))}
            </div>
          </section>
        )}

        {evaluations.length === 0 ? (
          <section className="clinical-card px-6 py-14 text-center">
            <h2 className="text-xl font-bold">{pendingLinks.length > 0 ? "Comienza tu primera evaluación" : "Sin evaluaciones todavía"}</h2>
            <p className="mt-2 text-sm text-on-surface-variant">{pendingLinks.length > 0 ? "Haz clic en «Comenzar» para realizar la prueba. El resultado quedará registrado aquí." : "Cuando completes tu primera evaluación, el resultado aparecerá aquí."}</p>
          </section>
        ) : (
          <section className="clinical-card overflow-hidden" aria-labelledby="history-title">
            <div className="flex items-center justify-between border-b border-outline-variant/25 px-5 py-5 sm:px-6">
              <div>
                <p className="eyebrow">Historial</p>
                <h2 id="history-title" className="mt-1 text-xl font-bold">Mis evaluaciones</h2>
              </div>
            </div>
            <div className="divide-y divide-outline-variant/25">
              {evaluations.slice(0, 10).map((ev, index) => (
                <article key={ev.id} className="grid gap-3 px-5 py-4 sm:grid-cols-[1fr_1fr_auto] sm:items-center sm:px-6">
                  <div>
                    <p className="font-bold">{new Date(ev.created_at).toLocaleDateString("es-PE", { dateStyle: "long" })}</p>
                    <p className="mt-0.5 text-xs text-on-surface-variant">{index === 0 ? "Más reciente" : `Evaluación ${evaluations.length - index}`}</p>
                  </div>
                  <div className="text-sm">
                    <p className="capitalize">{ev.result?.copingStyle?.style ?? "Resultado disponible"}</p>
                    <p className="mt-0.5 text-xs text-on-surface-variant">{formatDuration(ev.total_execution_seconds)}</p>
                  </div>
                  <Link href={`/patient/evaluations/${ev.id}`} className="button-secondary text-sm">Ver resultado</Link>
                </article>
              ))}
            </div>
            {evaluations.length > 10 && (
              <div className="border-t border-outline-variant/25 px-5 py-4 sm:px-6">
                <p className="text-sm text-on-surface-variant">Mostrando las 10 más recientes de {evaluations.length} en total.</p>
              </div>
            )}
          </section>
        )}

        <StatusAlert tone="info">
          Los resultados son orientativos y de uso exclusivo del profesional responsable de tu evaluación.
        </StatusAlert>
      </main>
    </div>
  );
}
