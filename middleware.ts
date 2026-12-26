import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

export async function middleware(request: NextRequest) {
  const response = NextResponse.next();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() { return request.cookies.getAll(); },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return response;

  const { pathname } = request.nextUrl;
  const { data: isOwner } = await supabase.rpc("is_license_owner");

  if ((pathname === "/doctor" || pathname === "/doctor/dashboard") && isOwner) {
    return NextResponse.redirect(new URL("/owner", request.url));
  }

  if (pathname === "/owner" && !isOwner) {
    const { data: license } = await supabase
      .from("test_licenses")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (license) return NextResponse.redirect(new URL("/doctor/dashboard", request.url));
  }

  return response;
}

export const config = {
  matcher: ["/doctor", "/doctor/dashboard", "/owner"],
};
