import { createSupabaseServerClient } from "@/lib/supabase/server";

export type PatientApiErrorCode =
  | "UNAUTHORIZED"
  | "AUTH_UNAVAILABLE"
  | "READ_FAILED";

export function patientApiError(error: string, code: PatientApiErrorCode, status: number) {
  return Response.json({ error, code }, { status });
}

export async function requirePatient() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false as const,
      response: patientApiError(
        "El servicio de autenticación no está configurado.",
        "AUTH_UNAVAILABLE",
        503,
      ),
    };
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return {
      ok: false as const,
      response: patientApiError("La sesión no es válida o ha expirado.", "UNAUTHORIZED", 401),
    };
  }

  const { data: patient, error: patientError } = await supabase
    .from("patients")
    .select("id, nombre, apellido, doctor_id, email")
    .eq("patient_user_id", user.id)
    .maybeSingle();

  if (patientError) {
    return {
      ok: false as const,
      response: patientApiError("No se pudo cargar tu ficha.", "READ_FAILED", 500),
    };
  }

  if (!patient) {
    return {
      ok: false as const,
      response: patientApiError("No tienes una ficha de paciente asociada.", "UNAUTHORIZED", 401),
    };
  }

  return { ok: true as const, supabase, user, patient };
}
