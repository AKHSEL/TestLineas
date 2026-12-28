import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { updateSupabaseSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isEntryPoint =
    pathname === "/doctor" ||
    pathname === "/doctor/dashboard" ||
    pathname === "/owner";

  if (isEntryPoint) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (url && key) {
      // Refresh the session first so updated cookies are carried into the response
      // even when we redirect. If we skipped this, an expired-but-refreshable token
      // would leave the browser without the new cookies after the redirect.
      const sessionResponse = await updateSupabaseSession(request);

      // After updateSupabaseSession the refreshed tokens are written back to
      // request.cookies, so a new client created here reads the fresh tokens.
      const supabase = createServerClient(url, key, {
        cookies: {
          getAll() { return request.cookies.getAll(); },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          },
        },
      });

      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        const { data: isOwner } = await supabase.rpc("is_license_owner");

        let redirectTarget: string | null = null;

        if ((pathname === "/doctor" || pathname === "/doctor/dashboard") && isOwner) {
          redirectTarget = "/owner";
        } else if (pathname === "/owner" && !isOwner) {
          const { data: license } = await supabase
            .from("test_licenses")
            .select("user_id")
            .eq("user_id", user.id)
            .maybeSingle();
          if (license) redirectTarget = "/doctor/dashboard";
        }

        if (redirectTarget) {
          const redirectResponse = NextResponse.redirect(new URL(redirectTarget, request.url));
          // Copy the refreshed session cookies from sessionResponse to the redirect
          // so the browser receives updated tokens regardless of the redirect.
          sessionResponse.cookies.getAll().forEach(({ name, value, ...opts }) => {
            redirectResponse.cookies.set(name, value, opts);
          });
          return redirectResponse;
        }
      }

      return sessionResponse;
    }
  }

  return updateSupabaseSession(request);
}

export const config = {
  matcher: ["/doctor/:path*", "/api/doctor/:path*", "/owner/:path*", "/api/owner/:path*", "/patient/:path*", "/api/patient/:path*"],
};
