import { doctorApiError, logSupabaseFailure, requireActiveDoctor } from "@/lib/supabase/doctor-auth";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireActiveDoctor();
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const { data: patient, error: patientError } = await auth.supabase
    .from("patients")
    .select("id, nombre, patient_user_id")
    .eq("id", id)
    .single();

  if (patientError || !patient) {
    if (patientError) logSupabaseFailure("portal:patient", patientError);
    return doctorApiError("Paciente no encontrado.", "NOT_FOUND", 404);
  }

  if (patient.patient_user_id) {
    return doctorApiError("Este paciente ya tiene acceso al portal.", "WRITE_FAILED", 409);
  }

  const { data, error } = await auth.supabase
    .from("patient_activation_tokens")
    .insert({ patient_id: patient.id, created_by: auth.user.id })
    .select("token, expires_at")
    .single();

  if (error) {
    logSupabaseFailure("portal:token", error);
    return doctorApiError("No se pudo generar el enlace de activación.", "WRITE_FAILED", 500);
  }

  return Response.json({ token: data.token, expires_at: data.expires_at }, { status: 201 });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireActiveDoctor();
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const { data: patient, error: patientError } = await auth.supabase
    .from("patients")
    .select("id, patient_user_id")
    .eq("id", id)
    .single();

  if (patientError || !patient) {
    if (patientError) logSupabaseFailure("portal:revoke-patient", patientError);
    return doctorApiError("Paciente no encontrado.", "NOT_FOUND", 404);
  }

  if (!patient.patient_user_id) {
    return doctorApiError("Este paciente no tiene acceso al portal.", "NOT_FOUND", 404);
  }

  const { createSupabaseAdminClient } = await import("@/lib/supabase/admin");
  const admin = createSupabaseAdminClient();
  if (!admin) return doctorApiError("Servicio no disponible.", "AUTH_UNAVAILABLE", 503);

  const patientUserId = patient.patient_user_id;

  // 1. Invalidar todos los tokens de activación pendientes
  const { error: tokenError } = await admin
    .from("patient_activation_tokens")
    .update({ used_at: new Date().toISOString() })
    .eq("patient_id", id)
    .is("used_at", null);

  if (tokenError) {
    logSupabaseFailure("portal:revoke-tokens", tokenError);
  }

  // 2. Invalidar sesiones activas del paciente
  await admin.auth.admin.signOut(patientUserId, "global").catch((err: unknown) => {
    console.error("[portal:revoke] signOut failed (non-fatal):", err);
  });

  // 3. Eliminar el usuario de Auth (no-fatal si ya no existe)
  const { error: deleteUserError } = await admin.auth.admin.deleteUser(patientUserId);
  if (deleteUserError) {
    console.error("[portal:revoke] deleteUser failed (non-fatal):", deleteUserError.message);
  }

  // 4. Nullear patient_user_id en la tabla patients
  const { error } = await admin
    .from("patients")
    .update({ patient_user_id: null })
    .eq("id", id);

  if (error) {
    logSupabaseFailure("portal:revoke", error);
    return doctorApiError("No se pudo revocar el acceso.", "WRITE_FAILED", 500);
  }

  return new Response(null, { status: 204 });
}
