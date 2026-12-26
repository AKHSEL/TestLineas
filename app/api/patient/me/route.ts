import { patientApiError, requirePatient } from "@/lib/supabase/patient-auth";

export async function GET() {
  const auth = await requirePatient();
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("patients")
    .select("id, nombre, apellido, document_type, document_number, email, created_at")
    .eq("id", auth.patient.id)
    .single();

  if (error) {
    console.error("[patient-me]", error.message);
    return patientApiError("No se pudo cargar tu ficha.", "READ_FAILED", 500);
  }

  return Response.json(data);
}
