import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Everything is gated behind sign-in except these — kept public so anyone
// can read the ruleset and how markets work before deciding to sign in.
const PUBLIC_PATHS = ["/rules", "/learn"];

function isPublicPath(pathname: string) {
  return (
    PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`)) ||
    pathname.startsWith("/auth")
  );
}

// Refreshes the Supabase session cookie on every request (without this,
// server components see a stale/expired session after the access token
// rotates) and redirects signed-out visitors away from every route except
// PUBLIC_PATHS — real authorization is still RLS + is_campus_user(), this
// is purely a "don't show them anything" UX gate.
export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Do not add logic between createServerClient and getUser() — this call
  // is what actually refreshes the token; anything before it can race.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // "/" is the sign-in landing itself (app/page.tsx renders SignInGate when
  // signed out) — redirecting it to "/" would loop, so it's implicitly
  // allowed through here rather than listed in PUBLIC_PATHS.
  if (!user && pathname !== "/" && !isPublicPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
