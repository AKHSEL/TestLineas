import { rateLimit } from "@/lib/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");
  if (!token) return Response.json({ error: "Token requerido." }, { status: 400 });

  const admin = createSupabaseAdminClient();
  if (!admin) return Response.json({ error: "Servicio no disponible." }, { status: 503 });

  const { data, error } = await admin.rpc("get_patient_activation_token", { p_token: token });
  if (error || !data || data.length === 0) {
    return Response.json({ error: "El enlace no es válido o ya expiró." }, { status: 404 });
  }

  const row = data[0] as { patient_id: string; nombre: string; apellido: string; has_account: boolean };
  if (row.has_account) {
    return Response.json({ error: "Este enlace ya fue usado. Inicia sesión directamente." }, { status: 409 });
  }

  // Retrieve the patient's email from the patients table so the frontend
  // can pre-fill the field without exposing the email in the URL.
  const { data: patientRow } = await admin
    .from("patients")
    .select("email")
    .eq("id", row.patient_id)
    .maybeSingle();

  return Response.json({ nombre: row.nombre, apellido: row.apellido, email: patientRow?.email ?? null });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as { token?: string; email?: string; password?: string } | null;
  if (!body?.token || !body.email || !body.password) {
    return Response.json({ error: "Datos incompletos." }, { status: 400 });
  }
  if (body.password.length < 8) {
    return Response.json({ error: "La contraseña debe tener al menos 8 caracteres." }, { status: 400 });
  }

  if (!await rateLimit(`activate:${body.token}`, 5, 300_000)) {
    return Response.json({ error: "Demasiados intentos. Espera unos minutos." }, { status: 429 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) return Response.json({ error: "Servicio no disponible." }, { status: 503 });

  // Validate token
  const { data: tokenData, error: tokenError } = await admin.rpc("get_patient_activation_token", { p_token: body.token });
  if (tokenError || !tokenData || tokenData.length === 0) {
    return Response.json({ error: "El enlace no es válido o ya expiró." }, { status: 404 });
  }
  const row = tokenData[0] as { patient_id: string; nombre: string; apellido: string; has_account: boolean };
  if (row.has_account) {
    return Response.json({ error: "Este enlace ya fue usado." }, { status: 409 });
  }

  // Create Supabase user
  const { data: userData, error: userError } = await admin.auth.admin.createUser({
    email: body.email,
    password: body.password,
    email_confirm: true,
  });

  if (userError) {
    if (userError.message.toLowerCase().includes("already registered") || userError.message.includes("already been registered")) {
      return Response.json({ error: "Este correo ya tiene una cuenta. Usa otro correo o contacta al profesional." }, { status: 409 });
    }
    console.error("[patient-activate:create-user]", userError.message);
    return Response.json({ error: "No se pudo crear la cuenta." }, { status: 500 });
  }

  // Link patient to new user
  const { error: linkError } = await admin
    .from("patients")
    .update({ patient_user_id: userData.user.id, email: body.email })
    .eq("id", row.patient_id)
    .is("patient_user_id", null);

  if (linkError) {
    // Roll back: delete created user
    await admin.auth.admin.deleteUser(userData.user.id);
    console.error("[patient-activate:link]", linkError.message);
    return Response.json({ error: "No se pudo vincular la cuenta." }, { status: 500 });
  }

  // Mark token used
  await admin
    .from("patient_activation_tokens")
    .update({ used_at: new Date().toISOString() })
    .eq("token", body.token);

  return Response.json({ ok: true });
}
