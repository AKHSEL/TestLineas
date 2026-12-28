import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * Verifica si un request está dentro del límite permitido.
 * Usa una tabla en Supabase para que el estado persista entre instancias serverless.
 *
 * @param key       Identificador único del rate limit (ej. "create-doctor:1.2.3.4")
 * @param windowMs  Ventana de tiempo en milisegundos
 * @param max       Número máximo de requests permitidos en la ventana
 * @returns true si el request está permitido, false si debe ser rechazado (429)
 */
export async function rateLimit(
  key: string,
  max: number,
  windowMs: number,
): Promise<boolean> {
  const admin = createSupabaseAdminClient();
  if (!admin) {
    // Sin cliente, el rate limit no puede aplicarse; permitimos el request (best-effort)
    console.error("[rate-limit] No se pudo crear el cliente Supabase admin.");
    return true;
  }

  const windowSeconds = Math.ceil(windowMs / 1000);

  const { data, error } = await admin.rpc("check_rate_limit", {
    p_key: key,
    p_window_seconds: windowSeconds,
    p_max_requests: max,
  });

  if (error) {
    // Si la DB falla, permitimos el request (best-effort, no bloqueamos funcionalidad)
    console.error("[rate-limit] Error al verificar rate limit:", error.message);
    return true;
  }

  return data === true;
}
