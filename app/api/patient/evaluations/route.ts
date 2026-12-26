import { patientApiError, requirePatient } from "@/lib/supabase/patient-auth";

export async function GET() {
  const auth = await requirePatient();
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("evaluations")
    .select("id, nombre, apellido, result, rankings, total_execution_seconds, average_response_seconds, started_at, finished_at, created_at")
    .eq("patient_id", auth.patient.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[patient-evaluations]", error.message);
    return patientApiError("No se pudo cargar el historial.", "READ_FAILED", 500);
  }

  return Response.json(data ?? []);
}
