"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { BrandMark, StatusAlert } from "@/app/components/clinical-ui";

type LinePosition = { code?: string; name?: string; rank: number; zoneLabel?: string; interpretation: string };
type PairResult = { label?: string; orientation?: string; description?: string };
type StoredResult = {
  claveAfrontamiento?: string;
  copingStyle?: { style?: string; description?: string; dimensions?: { conocimiento?: string; planeamiento?: string; enfrentamiento?: string } };
  individualPositions?: LinePosition[];
  threePairs?: { par1?: PairResult; par2?: PairResult; par3?: PairResult };
  negativeTrio?: { levelLabel?: string; levelText?: string; dominantLabel?: string };
  time?: { label?: string } | null;
};
type Evaluation = {
  id: string;
  nombre: string;
  apellido: string;
  result: StoredResult;
  total_execution_seconds: number;
  average_response_seconds: number;
  created_at: string;
};

function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m ? `${m} min ${s} s` : `${s} s`;
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="clinical-card p-5">
      <p className="text-[10px] font-extrabold uppercase tracking-wide text-on-surface-variant">{label}</p>
      <p className="mt-2 text-lg font-extrabold capitalize">{value}</p>
    </article>
  );
}

export default function PatientEvaluationPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/patient/evaluations/${id}`);
      if (response.status === 401) { router.replace("/patient?reason=session_expired"); return; }
      const data = await response.json().catch(() => null) as (Evaluation & { error?: string }) | null;
      if (!response.ok || !data?.id) throw new Error(data?.error ?? "No se pudo cargar la evaluación.");
      setEvaluation(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al cargar.");
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => { void load(); }, [load]);

  if (loading) return (
    <div className="min-h-screen bg-surface">
      <header className="border-b border-outline-variant/45 bg-white py-3">
        <div className="mx-auto max-w-5xl px-5 sm:px-8"><div className="h-11 w-40 animate-pulse rounded bg-surface-container-low" /></div>
      </header>
      <main className="mx-auto max-w-5xl space-y-4 p-5 sm:p-8">
        <div className="h-32 animate-pulse rounded-lg bg-surface-container-low" />
      </main>
    </div>
  );

  if (!evaluation) return (
    <div className="min-h-screen bg-surface">
      <header className="border-b border-outline-variant/45 bg-white py-3">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 sm:px-8">
          <BrandMark compact />
          <Link href="/patient/dashboard" className="button-quiet">Volver</Link>
        </div>
      </header>
      <main className="flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-4">
          <StatusAlert>{error ?? "No se encontró la evaluación."}</StatusAlert>
          <Link href="/patient/dashboard" className="button-primary block w-full text-center">Volver al portal</Link>
        </div>
      </main>
    </div>
  );

  const result = evaluation.result;
  const copingStyle = result?.copingStyle;
  const negativeTrio = result?.negativeTrio;
  const dimensions = copingStyle?.dimensions;
  const pairs = result?.threePairs;
  const positions = [...(result?.individualPositions ?? [])].sort((a, b) => a.rank - b.rank);

  return (
    <div className="min-h-screen bg-surface">
      <header className="border-b border-outline-variant/45 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <BrandMark compact />
          <Link href="/patient/dashboard" className="button-quiet">Volver al portal</Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-7 px-5 py-8 sm:px-8 sm:py-10">
        <header>
          <p className="eyebrow">Resultado</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
            {new Date(evaluation.created_at).toLocaleDateString("es-PE", { dateStyle: "long" })}
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Duración: {formatDuration(evaluation.total_execution_seconds)} · Promedio por imagen: {Number(evaluation.average_response_seconds).toFixed(1)} s
          </p>
        </header>

        {copingStyle && (
          <section className="clinical-card overflow-hidden" aria-labelledby="coping-title">
            <div className="border-b border-outline-variant/25 px-5 py-5 sm:px-6">
              <p className="eyebrow">Perfil de afrontamiento</p>
              <h2 id="coping-title" className="mt-1 text-xl font-bold capitalize">{copingStyle.style}</h2>
              {copingStyle.description && <p className="mt-2 text-sm leading-6 text-on-surface-variant">{copingStyle.description}</p>}
            </div>
            {dimensions && (
              <div className="grid gap-4 p-5 sm:grid-cols-3 sm:p-6">
                {(["conocimiento", "planeamiento", "enfrentamiento"] as const).map((dim) => (
                  dimensions[dim] && <InfoCard key={dim} label={dim} value={dimensions[dim] ?? ""} />
                ))}
              </div>
            )}
          </section>
        )}

        {negativeTrio && (
          <section className="clinical-card overflow-hidden" aria-labelledby="trio-title">
            <div className="border-b border-outline-variant/25 px-5 py-5 sm:px-6">
              <p className="eyebrow">Trío negativo</p>
              <h2 id="trio-title" className="mt-1 text-xl font-bold">{negativeTrio.levelLabel}</h2>
              {negativeTrio.levelText && <p className="mt-2 text-sm leading-6 text-on-surface-variant">{negativeTrio.levelText}</p>}
            </div>
            {negativeTrio.dominantLabel && (
              <div className="p-5 sm:p-6">
                <p className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">Dominante</p>
                <p className="mt-2 font-semibold">{negativeTrio.dominantLabel}</p>
              </div>
            )}
          </section>
        )}

        {pairs && (
          <section className="clinical-card overflow-hidden" aria-labelledby="pairs-title">
            <div className="border-b border-outline-variant/25 px-5 py-5 sm:px-6">
              <p className="eyebrow">Tres pares</p>
              <h2 id="pairs-title" className="mt-1 text-xl font-bold">Dimensiones</h2>
            </div>
            <div className="grid gap-4 p-5 sm:grid-cols-3 sm:p-6">
              {([pairs.par1, pairs.par2, pairs.par3] as PairResult[]).filter(Boolean).map((pair, i) =>
                pair.label && (
                  <article key={i} className="clinical-card p-4">
                    <p className="text-[10px] font-extrabold uppercase tracking-wide text-on-surface-variant">{pair.label}</p>
                    <p className="mt-2 font-bold">{pair.orientation}</p>
                    {pair.description && <p className="mt-1 text-xs leading-5 text-on-surface-variant">{pair.description}</p>}
                  </article>
                )
              )}
            </div>
          </section>
        )}

        {positions.length > 0 && (
          <section className="clinical-card overflow-hidden" aria-labelledby="positions-title">
            <div className="border-b border-outline-variant/25 px-5 py-5 sm:px-6">
              <p className="eyebrow">Interpretación individual</p>
              <h2 id="positions-title" className="mt-1 text-xl font-bold">Posición de cada línea</h2>
            </div>
            <div className="divide-y divide-outline-variant/25">
              {positions.map((pos) => (
                <div key={pos.code} className="grid gap-2 px-5 py-4 sm:grid-cols-[80px_1fr] sm:gap-4 sm:px-6">
                  <div>
                    <p className="font-extrabold">{pos.code}</p>
                    <p className="text-xs text-on-surface-variant">Pos. {pos.rank} · {pos.zoneLabel}</p>
                  </div>
                  <p className="text-sm leading-6 text-on-surface-variant">{pos.interpretation}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        <StatusAlert tone="info">
          Estos resultados son de uso exclusivo para el profesional responsable de tu evaluación. No constituyen diagnóstico.
        </StatusAlert>
      </main>
    </div>
  );
}
