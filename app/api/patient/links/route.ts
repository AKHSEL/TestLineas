import { patientApiError, requirePatient } from "@/lib/supabase/patient-auth";

export async function GET() {
  const auth = await requirePatient();
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("evaluation_links")
    .select("id, token, status, expires_at, created_at")
    .eq("patient_id", auth.patient.id)
    .eq("status", "available")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[patient-links]", error.message);
    return patientApiError("No se pudo cargar los enlaces pendientes.", "READ_FAILED", 500);
  }

  return Response.json(data ?? []);
}
