"use client";

import Link from "next/link";
import { BrandMark } from "@/app/components/clinical-ui";

export default function CompletedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface p-5">
      <section className="clinical-card w-full max-w-lg overflow-hidden text-center">
        <div className="border-b border-outline-variant/25 bg-success-container px-6 py-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-success/20 bg-white text-2xl font-extrabold text-success" aria-hidden="true">✓</div>
          <p className="eyebrow mt-5 !text-success">Envío confirmado</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Evaluación completada</h1>
        </div>
        <div className="space-y-5 px-6 py-8 sm:px-10">
          <p className="text-sm leading-6 text-on-surface-variant">Tus respuestas fueron enviadas correctamente al profesional responsable. Los resultados serán revisados por tu evaluador.</p>
          <p className="text-sm text-on-surface-variant">Puedes cerrar esta ventana o volver a tu portal si tienes más evaluaciones pendientes.</p>
          <div className="flex flex-col items-center gap-3 pt-1 sm:flex-row sm:justify-center">
            <Link href="/patient/dashboard" className="button-secondary">Ir a mi portal</Link>
            <button
              type="button"
              onClick={() => window.close()}
              className="button-quiet text-sm"
            >
              Cerrar ventana
            </button>
          </div>
          <div className="flex justify-center pt-2"><BrandMark compact /></div>
        </div>
      </section>
    </main>
  );
}
