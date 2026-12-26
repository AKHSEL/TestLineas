import { patientApiError, requirePatient } from "@/lib/supabase/patient-auth";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requirePatient();
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const { data, error } = await auth.supabase
    .from("evaluations")
    .select("id, nombre, apellido, edad, sexo, estado_civil, ocupacion, estudios, convivientes, result, rankings, total_execution_seconds, average_response_seconds, started_at, finished_at, created_at")
    .eq("id", id)
    .eq("patient_id", auth.patient.id)
    .single();

  if (error) {
    if (error.code === "PGRST116") return patientApiError("Evaluación no encontrada.", "READ_FAILED", 404);
    console.error("[patient-evaluation-detail]", error.message);
    return patientApiError("No se pudo cargar la evaluación.", "READ_FAILED", 500);
  }

  return Response.json(data);
}
