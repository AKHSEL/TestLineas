import { requireLicenseOwner } from "@/lib/supabase/owner-auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  const auth = await requireLicenseOwner();
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null) as {
    email?: unknown;
    password?: unknown;
  } | null;

  if (
    !body ||
    typeof body.email !== "string" ||
    !EMAIL_RE.test(body.email) ||
    typeof body.password !== "string" ||
    body.password.length < 8
  ) {
    return Response.json(
      { error: "Email inválido o contraseña demasiado corta (mínimo 8 caracteres)." },
      { status: 400 },
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return Response.json({ error: "Servicio no configurado." }, { status: 503 });
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: body.email,
    password: body.password,
    email_confirm: true,
  });

  if (createError) {
    const msg = createError.message?.toLowerCase() ?? "";
    if (msg.includes("already") || msg.includes("exists")) {
      return Response.json({ error: "Ya existe una cuenta con ese correo." }, { status: 409 });
    }
    return Response.json({ error: "No se pudo crear la cuenta." }, { status: 500 });
  }

  const userId = created.user.id;

  const { error: licenseError } = await auth.supabase.rpc("owner_set_license", {
    p_user_id: userId,
    p_status: "active",
    p_valid_until: null,
  });

  if (licenseError) {
    await admin.auth.admin.deleteUser(userId);
    return Response.json({ error: "Cuenta creada pero no se pudo asignar la licencia. Intenta de nuevo." }, { status: 500 });
  }

  return Response.json({ userId, email: created.user.email }, { status: 201 });
}
