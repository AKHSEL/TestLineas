"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { BrandMark, ClinicalHeader, PageFooter, StatusAlert, StepIndicator } from "@/app/components/clinical-ui";
import { DOCUMENT_TYPE_LABELS, parsePatientDocument, type DocumentType } from "@/lib/patients";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

function NoTokenGate({ tokenWasProvided }: { tokenWasProvided: boolean }) {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    void (async () => {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) { setChecking(false); return; }
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        // Let middleware handle owner → /owner redirect, default to doctor
        router.replace("/doctor/dashboard");
        return;
      }
      setChecking(false);
    })();
  }, [router]);

  if (checking) {
    return <main className="flex min-h-screen items-center justify-center"><div className="h-8 w-8 animate-pulse rounded-full bg-primary-container" /></main>;
  }

  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,0.85fr)_minmax(440px,1.15fr)]">
      <section className="hidden flex-col justify-between bg-on-surface px-12 py-10 text-white lg:flex">
        <BrandMark inverse />
        <div className="max-w-md">
          <p className="text-sm font-medium text-white/65">Plataforma de evaluación psicológica</p>
          <h1 className="mt-5 text-4xl font-semibold leading-tight">Test de las Líneas</h1>
          <p className="mt-5 max-w-sm text-base leading-7 text-white/75">Herramienta de evaluación proyectiva para el seguimiento clínico de pacientes.</p>
        </div>
        <p className="border-t border-white/20 pt-5 text-xs text-white/65">Acceso mediante enlace de evaluación o credenciales profesionales</p>
      </section>

      <section className="flex items-center justify-center bg-surface px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-10 lg:hidden"><BrandMark /></div>

          {tokenWasProvided ? (
            <div className="clinical-card p-8">
              <p className="eyebrow mb-2">Enlace no válido</p>
              <h2 className="text-2xl font-extrabold tracking-tight">Este enlace ha expirado</h2>
              <p className="mt-3 text-sm leading-relaxed text-on-surface-variant">El enlace de evaluación no es válido o ya fue utilizado. Solicita uno nuevo al profesional responsable.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="mb-8">
                <p className="eyebrow mb-1">Bienvenido</p>
                <h2 className="text-2xl font-extrabold tracking-tight">¿Cómo deseas ingresar?</h2>
                <p className="mt-2 text-sm text-on-surface-variant">Selecciona tu tipo de acceso para continuar.</p>
              </div>

              <Link href="/doctor" className="clinical-card flex items-center gap-4 p-5 transition-colors hover:border-primary/30 hover:bg-primary-container/20">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-container text-primary">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5" aria-hidden="true">
                    <path d="M10 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3.465 14.493a1.23 1.23 0 0 0 .41 1.412A9.957 9.957 0 0 0 10 18c2.31 0 4.438-.784 6.131-2.1.43-.333.604-.903.408-1.41a7.002 7.002 0 0 0-13.074.003Z" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <p className="font-semibold">Acceso profesional</p>
                  <p className="text-sm text-on-surface-variant">Panel del psicólogo — pacientes, evaluaciones e informes</p>
                </div>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="ml-auto h-4 w-4 shrink-0 text-on-surface-variant" aria-hidden="true">
                  <path fillRule="evenodd" d="M8.22 5.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.75.75 0 0 1-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
                </svg>
              </Link>

              <Link href="/patient" className="clinical-card flex items-center gap-4 p-5 transition-colors hover:border-primary/30 hover:bg-primary-container/20">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-container text-primary">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5" aria-hidden="true">
                    <path fillRule="evenodd" d="M4.5 2A1.5 1.5 0 0 0 3 3.5v13A1.5 1.5 0 0 0 4.5 18h11a1.5 1.5 0 0 0 1.5-1.5V7.621a1.5 1.5 0 0 0-.44-1.06l-4.12-4.122A1.5 1.5 0 0 0 11.378 2H4.5Zm2.25 8.5a.75.75 0 0 0 0 1.5h6.5a.75.75 0 0 0 0-1.5h-6.5Zm0 3a.75.75 0 0 0 0 1.5h6.5a.75.75 0 0 0 0-1.5h-6.5Z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <p className="font-semibold">Portal del paciente</p>
                  <p className="text-sm text-on-surface-variant">Consulta tus evaluaciones y resultados</p>
                </div>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="ml-auto h-4 w-4 shrink-0 text-on-surface-variant" aria-hidden="true">
                  <path fillRule="evenodd" d="M8.22 5.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.75.75 0 0 1-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
                </svg>
              </Link>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

type FieldErrors = Partial<Record<"nombre" | "apellido" | "documento" | "edad", string>>;

function HomeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [sessionStatus, setSessionStatus] = useState<"loading" | "valid" | "invalid">(token ? "loading" : "invalid");
  const [linkedPatient, setLinkedPatient] = useState(false);
  const [hasPriorDemographics, setHasPriorDemographics] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [consentSaving, setConsentSaving] = useState(false);
  const [consentRecorded, setConsentRecorded] = useState(false);
  const [consentError, setConsentError] = useState<string | null>(null);
  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [documentType, setDocumentType] = useState<DocumentType>("dni");
  const [documentNumber, setDocumentNumber] = useState("");
  const [registering, setRegistering] = useState(false);
  const [registrationError, setRegistrationError] = useState<string | null>(null);
  const [edad, setEdad] = useState("");
  const [sexo, setSexo] = useState("Masculino");
  const [estadoCivil, setEstadoCivil] = useState("Soltero/a");
  const [ocupacion, setOcupacion] = useState("");
  const [estudios, setEstudios] = useState("");
  const [convivientes, setConvivientes] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});

  const doctorName = process.env.NEXT_PUBLIC_DOCTOR_NAME || "Profesional responsable";
  const doctorEmail = process.env.NEXT_PUBLIC_DOCTOR_EMAIL;
  const doctorPhone = process.env.NEXT_PUBLIC_DOCTOR_PHONE;

  useEffect(() => {
    if (!token) return;
    let active = true;
    fetch(`/api/test/session?token=${encodeURIComponent(token)}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("invalid");
        return response.json() as Promise<{ nombre: string | null; apellido: string | null; lastDemographics: { edad: string; sexo: string; estadoCivil: string; ocupacion: string; estudios: string; convivientes: string } | null }>;
      })
      .then((data) => {
        if (!active) return;
        if (data.nombre && data.apellido) {
          setNombre(data.nombre);
          setApellido(data.apellido);
          setLinkedPatient(true);
          if (data.lastDemographics) {
            setEdad(data.lastDemographics.edad);
            setSexo(data.lastDemographics.sexo);
            setEstadoCivil(data.lastDemographics.estadoCivil);
            setOcupacion(data.lastDemographics.ocupacion);
            setEstudios(data.lastDemographics.estudios);
            setConvivientes(data.lastDemographics.convivientes);
            setHasPriorDemographics(true);
          }
        }
        setSessionStatus("valid");
      })
      .catch(() => { if (active) setSessionStatus("invalid"); });
    return () => { active = false; };
  }, [token]);

  function continueToDetails() {
    if (!consentAccepted || !consentRecorded || consentSaving) return;
    if (linkedPatient && hasPriorDemographics) {
      sessionStorage.setItem("userData", JSON.stringify({
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        edad,
        sexo,
        estadoCivil,
        ocupacion: ocupacion.trim(),
        estudios: estudios.trim(),
        convivientes: convivientes.trim(),
      }));
      sessionStorage.removeItem("testOrder");
      router.push(`/test?token=${encodeURIComponent(token!)}`);
      return;
    }
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleConsentChange(checked: boolean) {
    setConsentAccepted(checked);
    setConsentRecorded(false);
    setConsentError(null);
    if (!checked) {
      sessionStorage.removeItem("consentStartedAt");
      sessionStorage.removeItem("consentToken");
      return;
    }

    setConsentSaving(true);
    try {
      const response = await fetch("/api/test/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await response.json() as { consentStartedAt?: string; error?: string };
      if (!response.ok || !data.consentStartedAt) {
        throw new Error(data.error ?? "No se pudo registrar el consentimiento.");
      }
      sessionStorage.setItem("consentStartedAt", data.consentStartedAt);
      sessionStorage.setItem("consentToken", token!);
      setConsentRecorded(true);
    } catch (error) {
      setConsentAccepted(false);
      setConsentError(error instanceof Error ? error.message : "No se pudo registrar el consentimiento.");
    } finally {
      setConsentSaving(false);
    }
  }

  async function handleComenzar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (registering) return;
    setRegistrationError(null);
    const nextErrors: FieldErrors = {};
    if (!nombre.trim()) nextErrors.nombre = "Ingresa tu nombre.";
    if (!apellido.trim()) nextErrors.apellido = "Ingresa tu apellido.";
    if (!linkedPatient) {
      const document = parsePatientDocument(documentType, documentNumber);
      if (!document.ok) nextErrors.documento = document.error;
      else if (!document.documentNumber) nextErrors.documento = "Ingresa tu documento.";
    }
    const numericAge = Number(edad);
    if (!edad.trim() || !Number.isFinite(numericAge) || numericAge < 1 || numericAge > 120) {
      nextErrors.edad = "Ingresa una edad entre 1 y 120 años.";
    }

    setErrors(nextErrors);
    const firstError = Object.keys(nextErrors)[0];
    if (firstError) {
      window.setTimeout(() => document.getElementById(firstError)?.focus(), 0);
      return;
    }

    if (!linkedPatient) {
      setRegistering(true);
      try {
        const response = await fetch("/api/test/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, nombre, apellido, document_type: documentType, document_number: documentNumber }),
        });
        const data = await response.json().catch(() => null) as { error?: string } | null;
        if (!response.ok) throw new Error(data?.error || "No se pudo crear la ficha.");
        setLinkedPatient(true);
      } catch (error) {
        setRegistrationError(error instanceof Error ? error.message : "No se pudo crear la ficha.");
        setRegistering(false);
        return;
      }
      setRegistering(false);
    }

    sessionStorage.setItem("userData", JSON.stringify({
      nombre: nombre.trim(),
      apellido: apellido.trim(),
      edad,
      sexo,
      estadoCivil,
      ocupacion: ocupacion.trim(),
      estudios: estudios.trim(),
      convivientes: convivientes.trim(),
    }));
    sessionStorage.removeItem("testOrder");
    router.push(`/test?token=${encodeURIComponent(token!)}`);
  }

  if (token && sessionStatus === "loading") {
    return <main className="flex min-h-screen items-center justify-center" aria-label="Validando enlace"><div className="h-8 w-8 animate-pulse rounded-full bg-primary-container" /></main>;
  }

  if (!token || sessionStatus === "invalid") {
    return <NoTokenGate tokenWasProvided={!!token} />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <ClinicalHeader right={<span className="hidden rounded-full bg-primary-container px-3 py-1.5 text-xs font-bold text-on-primary-container sm:block">Sesión de evaluación</span>} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-8 sm:px-8 sm:py-12">
        <div className="mx-auto mb-8 max-w-2xl"><StepIndicator current={step} /></div>

        {step === 1 ? (
          <section className="clinical-card mx-auto max-w-2xl overflow-hidden" aria-labelledby="consent-title">
            <div className="border-b border-outline-variant/45 px-6 py-7 sm:px-9">
              <p className="eyebrow">Antes de comenzar</p>
              <h1 id="consent-title" className="mt-2 text-3xl font-extrabold tracking-tight text-on-surface">Tu evaluación</h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-on-surface-variant">Lee esta información con calma. La prueba consiste en ordenar nueve imágenes según tu preferencia personal.</p>
            </div>
            <div className="space-y-6 px-6 py-7 sm:px-9 sm:py-9">
              <div className="grid divide-y divide-outline-variant/35 border-y border-outline-variant/35 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                {[
                  ["01", "Observa", "Mira cuidadosamente los nueve estímulos."],
                  ["02", "Ordena", "Elige desde el que más te gusta hasta el que menos."],
                  ["03", "Envía", "Confirma tu orden para finalizar."],
                ].map(([number, title, copy]) => (
                  <div key={number} className="p-4 sm:px-5">
                    <span className="text-xs font-semibold text-primary">{number}</span>
                    <h2 className="mt-2 text-sm font-semibold">{title}</h2>
                    <p className="mt-1 text-xs leading-5 text-on-surface-variant">{copy}</p>
                  </div>
                ))}
              </div>

              <StatusAlert tone="info">
                {linkedPatient ? <>Los datos que ingreses y tus respuestas serán enviados a <strong>{doctorName}</strong> para su revisión profesional.</> : <>Tus datos personales, incluido tu documento, y tus respuestas serán enviados a <strong>{doctorName}</strong> para crear tu ficha y revisar la evaluación.</>} Los resultados no se mostrarán en este dispositivo.
              </StatusAlert>

              {(doctorEmail || doctorPhone) && (
                <div className="rounded-lg border border-outline-variant/30 px-4 py-3 text-sm">
                  <p className="font-bold text-on-surface">Contacto responsable</p>
                  {doctorEmail && <p className="mt-1 text-on-surface-variant">{doctorEmail}</p>}
                  {doctorPhone && <p className="text-on-surface-variant">{doctorPhone}</p>}
                </div>
              )}

              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-outline-variant/45 p-4 text-sm leading-6 hover:bg-surface-container-low/50">
                <input type="checkbox" checked={consentAccepted} disabled={consentSaving} onChange={(event) => { void handleConsentChange(event.target.checked); }} className="mt-1 h-5 w-5 shrink-0 accent-primary" />
                <span>He leído la información y acepto realizar esta evaluación y enviar mis respuestas al profesional responsable.</span>
              </label>

              {consentError && <StatusAlert>{consentError}</StatusAlert>}
              {linkedPatient && hasPriorDemographics && (
                <StatusAlert tone="info">
                  Se usarán los datos de tu última evaluación. Si algo cambió (como tu edad), puedes actualizarlos.{" "}
                  <button type="button" onClick={() => setHasPriorDemographics(false)} className="font-semibold underline underline-offset-2 hover:opacity-75">
                    Actualizar datos
                  </button>
                </StatusAlert>
              )}
              <button type="button" onClick={continueToDetails} disabled={!consentAccepted || !consentRecorded || consentSaving} className="button-primary w-full sm:ml-auto sm:w-auto sm:min-w-40">{consentSaving ? "Registrando…" : "Continuar"}</button>
            </div>
          </section>
        ) : (
          <section className="clinical-card mx-auto max-w-3xl" aria-labelledby="details-title">
            <div className="border-b border-outline-variant/25 px-6 py-6 sm:px-9">
              <p className="eyebrow">Paso 2 de 3</p>
              <h1 id="details-title" className="mt-2 text-2xl font-extrabold tracking-tight">Datos personales</h1>
              <p className="mt-2 text-sm text-on-surface-variant">Completa los campos obligatorios para iniciar la prueba.</p>
            </div>
            <form className="space-y-8 px-6 py-7 sm:px-9 sm:py-9" onSubmit={handleComenzar} noValidate>
              {Object.keys(errors).length > 0 && <StatusAlert>Revisa los campos indicados antes de continuar.</StatusAlert>}

              <fieldset>
                <legend className="mb-5 text-base font-bold">Información básica</legend>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="nombre" className="clinical-label">Nombre <span className="text-error">*</span></label>
                    <input id="nombre" className="clinical-input read-only:bg-surface-container-low" autoComplete="given-name" value={nombre} readOnly={linkedPatient} onChange={(event) => setNombre(event.target.value)} aria-invalid={Boolean(errors.nombre)} aria-describedby={errors.nombre ? "nombre-error" : undefined} />
                    {errors.nombre && <p id="nombre-error" className="mt-1.5 text-xs font-medium text-error">{errors.nombre}</p>}
                  </div>
                  <div>
                    <label htmlFor="apellido" className="clinical-label">Apellido <span className="text-error">*</span></label>
                    <input id="apellido" className="clinical-input read-only:bg-surface-container-low" autoComplete="family-name" value={apellido} readOnly={linkedPatient} onChange={(event) => setApellido(event.target.value)} aria-invalid={Boolean(errors.apellido)} aria-describedby={errors.apellido ? "apellido-error" : undefined} />
                    {errors.apellido && <p id="apellido-error" className="mt-1.5 text-xs font-medium text-error">{errors.apellido}</p>}
                  </div>
                  {!linkedPatient && <>
                    <div>
                      <label htmlFor="documentType" className="clinical-label">Tipo de documento <span className="text-error">*</span></label>
                      <select id="documentType" className="clinical-input" value={documentType} onChange={(event) => setDocumentType(event.target.value as DocumentType)}>
                        <option value="dni">{DOCUMENT_TYPE_LABELS.dni}</option><option value="ce">{DOCUMENT_TYPE_LABELS.ce}</option><option value="passport">{DOCUMENT_TYPE_LABELS.passport}</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="documento" className="clinical-label">Número de documento <span className="text-error">*</span></label>
                      <input id="documento" className="clinical-input" inputMode={documentType === "dni" ? "numeric" : "text"} autoComplete="off" maxLength={18} value={documentNumber} onChange={(event) => setDocumentNumber(event.target.value)} aria-invalid={Boolean(errors.documento)} aria-describedby={errors.documento ? "documento-error" : undefined} />
                      {errors.documento && <p id="documento-error" className="mt-1.5 text-xs font-medium text-error">{errors.documento}</p>}
                    </div>
                  </>}
                  <div>
                    <label htmlFor="edad" className="clinical-label">Edad <span className="text-error">*</span></label>
                    <input id="edad" className="clinical-input" inputMode="numeric" type="number" min={1} max={120} value={edad} onChange={(event) => setEdad(event.target.value)} aria-invalid={Boolean(errors.edad)} aria-describedby={errors.edad ? "edad-error" : undefined} />
                    {errors.edad && <p id="edad-error" className="mt-1.5 text-xs font-medium text-error">{errors.edad}</p>}
                  </div>
                  <div>
                    <label htmlFor="sexo" className="clinical-label">Sexo</label>
                    <select id="sexo" className="clinical-input" value={sexo} onChange={(event) => setSexo(event.target.value)}>
                      <option>Masculino</option><option>Femenino</option><option>Otro</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="estadoCivil" className="clinical-label">Estado civil</label>
                    <select id="estadoCivil" className="clinical-input" value={estadoCivil} onChange={(event) => setEstadoCivil(event.target.value)}>
                      <option>Soltero/a</option><option>Casado/a</option><option>Divorciado/a</option><option>Viudo/a</option>
                    </select>
                  </div>
                </div>
              </fieldset>

              <fieldset className="border-t border-outline-variant/25 pt-7">
                <legend className="mb-1 text-base font-bold">Contexto personal</legend>
                <p className="mb-5 text-xs text-on-surface-variant">Estos campos son opcionales.</p>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="ocupacion" className="clinical-label">Ocupación</label>
                    <input id="ocupacion" className="clinical-input" autoComplete="organization-title" value={ocupacion} onChange={(event) => setOcupacion(event.target.value)} />
                  </div>
                  <div>
                    <label htmlFor="estudios" className="clinical-label">Estudios o profesión</label>
                    <input id="estudios" className="clinical-input" value={estudios} onChange={(event) => setEstudios(event.target.value)} />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="convivientes" className="clinical-label">¿Con quiénes vives?</label>
                    <textarea id="convivientes" className="clinical-input min-h-24 resize-y" rows={3} placeholder="Personas y relación contigo" value={convivientes} onChange={(event) => setConvivientes(event.target.value)} />
                  </div>
                </div>
              </fieldset>

              {registrationError && <StatusAlert>{registrationError}</StatusAlert>}
              <div className="flex flex-col-reverse gap-3 border-t border-outline-variant/25 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <button type="button" onClick={() => setStep(1)} className="button-quiet">Volver</button>
                <button type="submit" disabled={registering} className="button-primary sm:min-w-48">{registering ? "Registrando…" : "Comenzar evaluación →"}</button>
              </div>
            </form>
          </section>
        )}
      </main>
      <PageFooter />
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<main className="flex min-h-screen items-center justify-center" aria-label="Cargando"><div className="h-8 w-8 animate-pulse rounded-full bg-primary-container" /></main>}>
      <HomeContent />
    </Suspense>
  );
}
