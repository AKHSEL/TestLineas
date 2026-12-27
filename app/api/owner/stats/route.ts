import { requireLicenseOwner } from "@/lib/supabase/owner-auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const auth = await requireLicenseOwner();
  if (!auth.ok) return auth.response;

  const admin = createSupabaseAdminClient();
  if (!admin) return Response.json({ error: "Servicio no configurado." }, { status: 503 });

  const now = new Date();
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();

  const [totalEvals, thisMonthEvals, lastMonthEvals, totalPatients] = await Promise.all([
    admin.from("evaluations").select("id", { count: "exact", head: true }),
    admin.from("evaluations").select("id", { count: "exact", head: true }).gte("created_at", thisMonthStart),
    admin.from("evaluations").select("id", { count: "exact", head: true }).gte("created_at", lastMonthStart).lt("created_at", thisMonthStart),
    admin.from("patients").select("id", { count: "exact", head: true }),
  ]);

  return Response.json({
    totalEvaluations: totalEvals.count ?? 0,
    evaluationsThisMonth: thisMonthEvals.count ?? 0,
    evaluationsLastMonth: lastMonthEvals.count ?? 0,
    totalPatients: totalPatients.count ?? 0,
  }, { headers: { "Cache-Control": "no-store" } });
}
