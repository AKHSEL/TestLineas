"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { BrandMark, ClinicalHeader, StatusAlert } from "@/app/components/clinical-ui";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type Stats = {
  totalEvaluations: number;
  evaluationsThisMonth: number;
  evaluationsLastMonth: number;
  totalPatients: number;
};

type License = {
  user_id: string;
  email: string;
  status: "active" | "suspended" | null;
  valid_until: string | null;
  updated_at: string | null;
  clear_expiry?: boolean;
};

type LicenseStatus = "active" | "expiring" | "expired" | "suspended" | "none";

const TODAY_LIMA = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Lima",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());

function getLicenseStatus(license: License): LicenseStatus {
  if (!license.status) return "none";
  if (license.status === "suspended") return "suspended";
  if (!license.valid_until) return "active";
  if (license.valid_until < TODAY_LIMA) return "expired";
  const daysLeft = Math.ceil(
    (new Date(license.valid_until + "T12:00:00Z").getTime() - Date.now()) / 86_400_000,
  );
  if (daysLeft <= 30) return "expiring";
  return "active";
}

const STATUS_LABEL: Record<LicenseStatus, string> = {
  active: "Activa",
  expiring: "Por vencer",
  expired: "Vencida",
  suspended: "Suspendida",
  none: "Sin licencia",
};

const STATUS_STYLES: Record<LicenseStatus, string> = {
  active: "bg-success-container text-success border-success/20",
  expiring: "bg-amber-50 text-amber-700 border-amber-200",
  expired: "bg-error-container text-error border-error/20",
  suspended: "bg-surface-container text-on-surface-variant border-outline-variant",
  none: "bg-surface-container text-on-surface-variant border-outline-variant",
};

const CARD_ACCENT: Record<LicenseStatus, string> = {
  active: "border-l-success",
  expiring: "border-l-amber-400",
  expired: "border-l-error",
  suspended: "border-l-outline",
  none: "border-l-outline-variant",
};

function StatusBadge({ status }: { status: LicenseStatus }) {
  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-semibold ${STATUS_STYLES[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

function StatCard({ label, value, accent, sub }: { label: string; value: number; accent?: string; sub?: string }) {
  return (
    <div className="clinical-card flex flex-col gap-1 px-5 py-4">
      <span className={`text-2xl font-bold tabular-nums ${accent ?? "text-on-surface"}`}>{value}</span>
      <span className="text-xs text-on-surface-variant">{label}</span>
      {sub && <span className="text-[11px] text-on-surface-variant/70">{sub}</span>}
    </div>
  );
}

function generatePassword(): string {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789!@#$";
  return Array.from(crypto.getRandomValues(new Uint8Array(14)))
    .map(b => chars[b % chars.length])
    .join("");
}

export default function OwnerPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [session, setSession] = useState(false);
  const [loading, setLoading] = useState(true);
  const [licenses, setLicenses] = useState<License[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [clearingExpiry, setClearingExpiry] = useState<string | null>(null);

  const [showNewDoctor, setShowNewDoctor] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPasswordVisible, setNewPasswordVisible] = useState(true);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ email: string; password: string } | null>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);
  const [deletingConfirm, setDeletingConfirm] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const [forgotMode, setForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);

  const refresh = useCallback(async () => {
    const [licensesRes, statsRes] = await Promise.all([
      fetch("/api/owner/licenses", { cache: "no-store" }),
      fetch("/api/owner/stats", { cache: "no-store" }),
    ]);
    if (licensesRes.status === 401) { setSession(false); setError(null); return; }
    if (licensesRes.status === 403) { setError("Esta cuenta no tiene acceso a la administración de licencias."); return; }
    const data = await licensesRes.json().catch(() => null);
    if (!licensesRes.ok || !Array.isArray(data)) { setError("No se pudieron cargar las licencias."); return; }
    setSession(true); setLicenses(data); setError(null);
    if (statsRes.ok) setStats(await statsRes.json().catch(() => null) as Stats | null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const client = createSupabaseBrowserClient();
      const { data: { user } } = client ? await client.auth.getUser() : { data: { user: null } };
      if (cancelled) return;
      if (user) await refresh();
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [refresh]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError(null);
    const client = createSupabaseBrowserClient();
    const result = client
      ? await client.auth.signInWithPassword({ email, password })
      : { error: new Error("Servicio no configurado") };
    setPassword("");
    if (result.error) setError("Credenciales incorrectas. Verifica e intenta de nuevo.");
    else await refresh();
    setLoading(false);
  }

  async function sendOwnerReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setForgotLoading(true);
    const client = createSupabaseBrowserClient();
    if (client) {
      await client.auth.resetPasswordForEmail(forgotEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
    }
    setForgotSent(true);
    setForgotLoading(false);
  }

  async function save(license: License) {
    setSaving(license.user_id); setError(null);
    const response = await fetch("/api/owner/licenses", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: license.user_id,
        status: license.status,
        validUntil: license.valid_until,
        removeExpiry: license.clear_expiry === true,
      }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => null) as { error?: string } | null;
      setError(data?.error ?? "No se pudo guardar el cambio. Intenta nuevamente.");
    } else await refresh();
    setSaving(null);
  }

  function confirmClearExpiry(license: License) {
    if (clearingExpiry === license.user_id) {
      setLicenses(rows =>
        rows.map(row =>
          row.user_id === license.user_id
            ? { ...row, valid_until: null, clear_expiry: true }
            : row,
        ),
      );
      setClearingExpiry(null);
    } else {
      setClearingExpiry(license.user_id);
    }
  }

  async function logout() {
    await createSupabaseBrowserClient()?.auth.signOut();
    setSession(false); setLicenses([]); setEmail(""); setError(null);
  }

  async function createDoctor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true); setCreateError(null);
    const response = await fetch("/api/owner/doctors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: newEmail, password: newPassword }),
    });
    const data = await response.json().catch(() => null) as { error?: string } | null;
    if (!response.ok) {
      setCreateError(data?.error ?? "No se pudo crear la cuenta.");
      setCreating(false);
      return;
    }
    setCreated({ email: newEmail, password: newPassword });
    setNewEmail(""); setNewPassword("");
    setCreating(false);
    await refresh();
  }

  async function deleteDoctor(userId: string) {
    setDeleting(userId); setError(null);
    const response = await fetch("/api/owner/doctors", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => null) as { error?: string } | null;
      setError(data?.error ?? "No se pudo eliminar la cuenta.");
    } else {
      setDeletingConfirm(null);
      await refresh();
    }
    setDeleting(null);
  }

  async function copyCredentials(em: string, pw: string) {
    await navigator.clipboard.writeText(`Correo: ${em}\nContraseña: ${pw}`);
    setCopiedCreds(true);
    setTimeout(() => setCopiedCreds(false), 2000);
  }

  const statuses = licenses.map(getLicenseStatus);
  const countActive = statuses.filter(s => s === "active").length;
  const countExpiring = statuses.filter(s => s === "expiring").length;
  const countIssues = statuses.filter(s => s === "expired" || s === "suspended" || s === "none").length;

  if (!session && !loading) {
    return (
      <main className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,0.85fr)_minmax(440px,1.15fr)]">
        <section className="hidden flex-col justify-between bg-on-surface px-12 py-10 text-white lg:flex">
          <BrandMark inverse />
          <div className="max-w-md">
            <p className="text-sm font-medium text-white/65">Administración del sistema</p>
            <h1 className="mt-5 text-4xl font-semibold leading-tight">Panel de licencias</h1>
            <p className="mt-5 max-w-sm text-base leading-7 text-white/75">Gestiona las cuentas de profesionales, activa licencias y controla el acceso a la plataforma.</p>
          </div>
          <p className="border-t border-white/20 pt-5 text-xs text-white/65">Acceso restringido al administrador</p>
        </section>

        <section className="flex items-center justify-center bg-surface px-5 py-10 sm:px-8">
          <div className="w-full max-w-md">
            <div className="mb-8 lg:hidden"><BrandMark /></div>

            {forgotMode ? (
              <div className="clinical-card space-y-6 p-6 sm:p-8">
                {forgotSent ? (
                  <div className="space-y-4 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-success/20 bg-success-container text-xl font-extrabold text-success" aria-hidden="true">✓</div>
                    <div>
                      <p className="eyebrow !text-success">Correo enviado</p>
                      <h2 className="mt-1 text-2xl font-semibold">Revisa tu bandeja</h2>
                      <p className="mt-2 text-sm text-on-surface-variant">Si ese correo tiene una cuenta, recibirás el enlace en breve.</p>
                    </div>
                    <button type="button" className="button-quiet" onClick={() => { setForgotMode(false); setForgotSent(false); setForgotEmail(""); }}>
                      Volver al inicio de sesión
                    </button>
                  </div>
                ) : (
                  <form onSubmit={sendOwnerReset} className="space-y-6">
                    <div>
                      <p className="eyebrow">Recuperar acceso</p>
                      <h2 className="mt-2 text-2xl font-semibold">¿Olvidaste tu contraseña?</h2>
                      <p className="mt-2 text-sm text-on-surface-variant">Ingresa tu correo y te enviaremos un enlace para restablecerla.</p>
                    </div>
                    <div>
                      <label className="clinical-label" htmlFor="forgot-email">Correo electrónico</label>
                      <input
                        id="forgot-email"
                        className="clinical-input"
                        type="email"
                        autoComplete="username"
                        required
                        value={forgotEmail}
                        onChange={e => setForgotEmail(e.target.value)}
                      />
                    </div>
                    <button className="button-primary w-full" disabled={forgotLoading}>
                      {forgotLoading ? "Enviando…" : "Enviar enlace"}
                    </button>
                    <button type="button" className="button-quiet w-full" onClick={() => { setForgotMode(false); setForgotEmail(""); }}>
                      Cancelar
                    </button>
                  </form>
                )}
              </div>
            ) : (
              <form onSubmit={login} className="clinical-card space-y-6 p-6 sm:p-8" aria-describedby={error ? "owner-error" : undefined}>
                <div>
                  <p className="eyebrow">Acceso restringido</p>
                  <h2 className="mt-2 text-3xl font-semibold">Administrador</h2>
                  <p className="mt-2 text-sm text-on-surface-variant">Ingresa con tus credenciales de administrador.</p>
                </div>
                {error && <StatusAlert id="owner-error">{error}</StatusAlert>}
                <div>
                  <label className="clinical-label" htmlFor="owner-email">Correo electrónico</label>
                  <input
                    id="owner-email"
                    className="clinical-input"
                    type="email"
                    autoComplete="username"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                  />
                </div>
                <div>
                  <label className="clinical-label" htmlFor="owner-password">Contraseña</label>
                  <input
                    id="owner-password"
                    className="clinical-input"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="mt-1.5 text-xs text-on-surface-variant underline hover:text-on-surface"
                    onClick={() => { setForgotMode(true); setForgotEmail(email); setError(null); }}
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>
                <button className="button-primary w-full" disabled={loading}>
                  {loading ? "Verificando…" : "Ingresar al panel"}
                </button>
              </form>
            )}
          </div>
        </section>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-surface">
      <ClinicalHeader
        compact
        right={
          session ? (
            <div className="flex items-center gap-3">
              <span className="hidden text-xs text-on-surface-variant sm:block">Panel de administración</span>
              <button onClick={logout} className="button-quiet text-sm">
                Cerrar sesión
              </button>
            </div>
          ) : null
        }
      />

      <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
        {loading ? (
          <p className="mt-8 text-sm text-on-surface-variant">Cargando…</p>
        ) : session ? (
          <>
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="eyebrow mb-1">Panel de administración</p>
                <h1 className="text-2xl font-extrabold tracking-tight">Licencias activas</h1>
                <p className="mt-1 text-sm text-on-surface-variant">
                  {licenses.length} {licenses.length === 1 ? "cuenta registrada" : "cuentas registradas"} · horario Perú (UTC−5)
                </p>
              </div>
              <button
                type="button"
                className="button-primary shrink-0"
                onClick={() => { setShowNewDoctor(v => !v); setCreated(null); setCreateError(null); }}
              >
                {showNewDoctor ? "Cancelar" : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
                      <path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" />
                    </svg>
                    Nuevo doctor
                  </>
                )}
              </button>
            </div>

            {showNewDoctor && (
              <div className="clinical-card mb-6 border-primary/20 p-6">
                {created ? (
                  <div>
                    <p className="eyebrow mb-1 text-success">Cuenta creada</p>
                    <h2 className="mb-4 text-lg font-bold">Comparte estas credenciales</h2>
                    <div className="rounded-lg border border-outline-variant bg-surface-container-low p-4 font-mono text-sm">
                      <p><span className="text-on-surface-variant">Correo: </span>{created.email}</p>
                      <p className="mt-1"><span className="text-on-surface-variant">Contraseña: </span>{created.password}</p>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <button
                        type="button"
                        className="button-primary"
                        onClick={() => void copyCredentials(created.email, created.password)}
                      >
                        {copiedCreds ? "¡Copiado!" : "Copiar credenciales"}
                      </button>
                      <a
                        href={`mailto:${created.email}?subject=Acceso%20al%20panel%20de%20Test%20de%20las%20L%C3%ADneas&body=Hola%2C%0A%0ATu%20cuenta%20ha%20sido%20creada.%0A%0ACorreo%3A%20${encodeURIComponent(created.email)}%0AContrase%C3%B1a%3A%20${encodeURIComponent(created.password)}%0A%0AIngresa%20en%3A%20${encodeURIComponent(typeof window !== "undefined" ? window.location.origin + "/doctor" : "/doctor")}`}
                        className="button-secondary"
                      >
                        Enviar por correo
                      </a>
                      <button
                        type="button"
                        className="button-quiet"
                        onClick={() => { setCreated(null); setShowNewDoctor(false); }}
                      >
                        Listo
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={createDoctor}>
                    <h2 className="mb-5 text-lg font-bold">Nueva cuenta de doctor</h2>
                    {createError && <div className="mb-4"><StatusAlert>{createError}</StatusAlert></div>}
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label className="clinical-label" htmlFor="new-email">Correo electrónico</label>
                        <input
                          id="new-email"
                          type="email"
                          className="clinical-input"
                          autoComplete="off"
                          required
                          value={newEmail}
                          onChange={e => setNewEmail(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="clinical-label" htmlFor="new-password">Contraseña inicial</label>
                        <div className="relative">
                          <input
                            id="new-password"
                            type={newPasswordVisible ? "text" : "password"}
                            className="clinical-input pr-20"
                            autoComplete="new-password"
                            minLength={8}
                            required
                            value={newPassword}
                            onChange={e => setNewPassword(e.target.value)}
                          />
                          <button
                            type="button"
                            onClick={() => setNewPasswordVisible(v => !v)}
                            className="absolute inset-y-0 right-1 my-1 min-w-16 rounded px-2 text-xs font-bold text-primary hover:bg-primary-container"
                          >
                            {newPasswordVisible ? "Ocultar" : "Mostrar"}
                          </button>
                        </div>
                      </div>
                      <div className="flex items-end">
                        <button
                          type="button"
                          className="button-secondary w-full"
                          onClick={() => setNewPassword(generatePassword())}
                        >
                          Generar contraseña
                        </button>
                      </div>
                    </div>
                    <div className="mt-5 flex gap-3">
                      <button type="submit" className="button-primary" disabled={creating}>
                        {creating ? "Creando…" : "Crear cuenta"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {stats && (
              <div className="mb-4">
                <p className="mb-2 px-0.5 text-xs font-semibold uppercase tracking-wide text-on-surface-variant">Actividad de la plataforma</p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <StatCard label="Evaluaciones totales" value={stats.totalEvaluations} />
                  <StatCard
                    label="Este mes"
                    value={stats.evaluationsThisMonth}
                    accent={stats.evaluationsThisMonth > stats.evaluationsLastMonth ? "text-success" : undefined}
                    sub={(() => {
                      const diff = stats.evaluationsThisMonth - stats.evaluationsLastMonth;
                      if (diff === 0) return "igual que el anterior";
                      return `${diff > 0 ? "+" : ""}${diff} vs mes anterior`;
                    })()}
                  />
                  <StatCard label="Mes anterior" value={stats.evaluationsLastMonth} />
                  <StatCard label="Pacientes registrados" value={stats.totalPatients} />
                </div>
              </div>
            )}

            {licenses.length > 0 && (
              <div className="mb-8">
                <p className="mb-2 px-0.5 text-xs font-semibold uppercase tracking-wide text-on-surface-variant">Estado de licencias</p>
                <div className="grid grid-cols-3 gap-3">
                  <StatCard label="Activas" value={countActive} accent="text-success" />
                  <StatCard label="Por vencer" value={countExpiring} accent={countExpiring > 0 ? "text-amber-600" : undefined} />
                  <StatCard label="Con problemas" value={countIssues} accent={countIssues > 0 ? "text-error" : undefined} />
                </div>
              </div>
            )}

            {error && <div className="mb-6"><StatusAlert>{error}</StatusAlert></div>}

            <section className="space-y-3" aria-label="Cuentas y licencias">
              {licenses.map(license => {
                const st = getLicenseStatus(license);
                const isSaving = saving === license.user_id;
                const isClearConfirming = clearingExpiry === license.user_id;
                const isDeleteConfirming = deletingConfirm === license.user_id;
                const isDeleting = deleting === license.user_id;
                return (
                  <div
                    key={license.user_id}
                    className={`clinical-card border-l-4 p-5 ${CARD_ACCENT[st]}`}
                  >
                    <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{license.email}</p>
                        {license.updated_at && (
                          <p className="mt-0.5 text-xs text-on-surface-variant">
                            Última edición {new Date(license.updated_at).toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric" })}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={st} />
                        {isDeleteConfirming ? (
                          <span className="flex items-center gap-1.5">
                            <span className="text-xs text-on-surface-variant">¿Eliminar cuenta?</span>
                            <button type="button" disabled={isDeleting} onClick={() => void deleteDoctor(license.user_id)} className="text-xs font-semibold text-error underline">{isDeleting ? "Eliminando…" : "Confirmar"}</button>
                            <button type="button" onClick={() => setDeletingConfirm(null)} className="text-xs text-on-surface-variant underline">Cancelar</button>
                          </span>
                        ) : (
                          <button type="button" onClick={() => setDeletingConfirm(license.user_id)} className="text-xs text-on-surface-variant underline hover:text-error" title="Eliminar cuenta">Eliminar</button>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-[170px_200px_1fr] sm:items-start">
                      <div>
                        <label className="clinical-label" htmlFor={`status-${license.user_id}`}>Estado</label>
                        <select
                          id={`status-${license.user_id}`}
                          className="clinical-input"
                          value={license.status ?? "active"}
                          onChange={e =>
                            setLicenses(rows =>
                              rows.map(row =>
                                row.user_id === license.user_id
                                  ? { ...row, status: e.target.value as License["status"] }
                                  : row,
                              ),
                            )
                          }
                        >
                          <option value="active">Activa</option>
                          <option value="suspended">Suspendida</option>
                        </select>
                      </div>

                      <div>
                        <label className="clinical-label" htmlFor={`date-${license.user_id}`}>Vence el</label>
                        <input
                          id={`date-${license.user_id}`}
                          className="clinical-input"
                          type="date"
                          value={license.valid_until ?? ""}
                          onChange={e => {
                            if (e.target.value)
                              setLicenses(rows =>
                                rows.map(row =>
                                  row.user_id === license.user_id
                                    ? { ...row, valid_until: e.target.value, clear_expiry: false }
                                    : row,
                                ),
                              );
                          }}
                        />
                        {license.valid_until ? (
                          isClearConfirming ? (
                            <div className="mt-1.5 flex items-center gap-2">
                              <span className="text-xs text-on-surface-variant">¿Quitar fecha?</span>
                              <button
                                type="button"
                                onClick={() => confirmClearExpiry(license)}
                                className="text-xs font-semibold text-error underline"
                              >
                                Confirmar
                              </button>
                              <button
                                type="button"
                                onClick={() => setClearingExpiry(null)}
                                className="text-xs text-on-surface-variant underline"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => confirmClearExpiry(license)}
                              className="mt-1.5 text-xs text-on-surface-variant underline hover:text-on-surface"
                            >
                              Quitar vencimiento
                            </button>
                          )
                        ) : (
                          <p className="mt-1.5 text-xs text-on-surface-variant">Sin fecha de vencimiento</p>
                        )}
                      </div>

                      <div className="flex flex-col sm:justify-end">
                        <span className="clinical-label invisible hidden sm:block" aria-hidden="true">&nbsp;</span>
                        <button
                          type="button"
                          className="button-primary"
                          disabled={saving !== null}
                          onClick={() => void save(license)}
                        >
                          {isSaving ? "Guardando…" : "Guardar cambios"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {licenses.length === 0 && (
                <div className="clinical-card px-6 py-12 text-center">
                  <p className="font-semibold">Sin cuentas registradas</p>
                  <p className="mt-1 text-sm text-on-surface-variant">Las cuentas de doctores aparecerán aquí una vez creadas.</p>
                </div>
              )}
            </section>
          </>
        ) : null}
      </main>
    </div>
  );
}
